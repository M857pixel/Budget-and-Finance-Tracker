/**
 * Executor for complex multi-step transaction operations requiring database interaction.
 *
 * Handles write actions (and keyword search) that cannot be fulfilled by simple
 * single-query repository calls. Coordinates validation, database reads, modifications,
 * and saves while enforcing business rules and safety constraints.
 *
 * Supported Operations (dispatched via executeComplexOperation):
 * 1. UPDATE_TRANSACTION_TYPE_BULK  --> bulkUpdateCategory()
 *    Mass recategorization: finds transactions whose NAME contains the search criteria
 *    (falling back to the description if no name matches) and moves them all to the
 *    new category, enforced case-insensitively against VALID_CATEGORIES ("Other" fallback).
 * 2. UPDATE_SINGLE_TRANSACTION     --> updateSingleTransaction()
 *    Finds a single transaction by keyword, type, or date (keyword first), refuses
 *    ambiguous matches (>1 candidate), then applies a partial update, preserving
 *    any fields the AI did not supply.
 * 3. SEARCH_TRANSACTIONS_BY_KEYWORD --> searchTransactions()
 *    Name-first substring search with description fallback; returns up to 10
 *    formatted results.
 * 4. CREATE_TRANSACTION            --> createTransaction()
 *    Validates category, amount, and date (silent fallback to "Other"/today) and
 *    persists a new non-recurring transaction.
 * 5. DELETE_TRANSACTION            --> deleteTransaction()
 *    Deletes by keyword, type, or date (keyword first). Ambiguous matches (>1) are
 *    blocked unless the user explicitly confirmed "delete all" via match_scope —
 *    the user-facing approval gate itself lives in AiAssistantController's
 *    confirmation flow.
 *
 * Conventions:
 * - Categories are enforced case-insensitively against VALID_CATEGORIES (16 values)
 * - Amount/date parsing is delegated to AiActionParameters; parseDate() falls
 *   back to today on missing or malformed input
 * - Every path returns a human-readable response string; "no match" and
 *   "need more detail" cases never throw
 */

package com.pocketledger.service;

import com.pocketledger.model.Transaction;
import com.pocketledger.repository.TransactionRepository;
import com.pocketledger.repository.UserRepository;
import org.springframework.stereotype.Service;
import com.pocketledger.model.User;
import java.math.BigDecimal;
import java.time.LocalDate;

import java.util.List;
import java.util.Map;
import java.util.Set;

@Service
public class AiOrchestratorService {

    private final TransactionRepository transactionRepository;
    private final UserRepository userRepository;
    public static final Set<String> VALID_CATEGORIES = Set.of(
            "Housing", "Utilities", "Groceries", "Dining", "Transportation",
            "Car Expenses", "Insurance", "Healthcare", "Debt Payments", "Phone & Internet",
            "Subscriptions", "Personal & Household", "Clothing", "Entertainment", "Income", "Other"
    );

    /** Initializes repository dependencies for complex operation execution. */
    public AiOrchestratorService(TransactionRepository tr, UserRepository ur) {
        this.transactionRepository = tr;
        this.userRepository = ur;
    }

    /** Dispatches a classified action to the appropriate complex operation handler. */
    public String executeComplexOperation(AiActionClassification classification, Long userId) {
        switch (classification.action()) {
            case "UPDATE_TRANSACTION_TYPE_BULK":
                return bulkUpdateCategory(userId, classification.parameters());
            case "SEARCH_TRANSACTIONS_BY_KEYWORD":
                return searchTransactions(userId, classification.parameters());
            case "CREATE_TRANSACTION" :
                return createTransaction(userId, classification.parameters());
            case "DELETE_TRANSACTION":
                return deleteTransaction(userId, classification.parameters());
            case "UPDATE_SINGLE_TRANSACTION":
                return updateSingleTransaction(userId, classification.parameters());
            default:
                throw new IllegalStateException("Unhandled action: " + classification.action());
        }
    }

    /** Recategorises all transactions whose name or description contains a given keyword. */
    private String bulkUpdateCategory(Long userId, Map<String, String> params) {
        String searchKeyword = params.get("search_criteria");
        String rawNewType = params.get("new_type");

        String newType = VALID_CATEGORIES.stream()// Enforce valid categories (case-insensitive)
                .filter(v -> v.equalsIgnoreCase(rawNewType))
                .findFirst()
                .orElse("Other");

        List<Transaction> matching = transactionRepository // Try name-first search
                .findByUser_UserIdAndTransactionNameContaining(userId, searchKeyword);

        if (matching.isEmpty()) {         // Fall back to description if name yields nothing
            matching = transactionRepository
                    .findByUser_UserIdAndTransactionDescriptionContaining(userId, searchKeyword);
        }

        if (matching.isEmpty()) {
            return "No transactions found matching '" + searchKeyword + "'.";
        }

        int updated = 0;
        for (Transaction t : matching) {
            t.updateDetails(null, newType, null, null, null, null);
            transactionRepository.save(t);
            updated++;
        }

        return String.format("Updated %d transaction%s from '%s' to '%s'.",
                updated, updated > 1 ? "s" : "",
                matching.get(0).getTransactionType(), newType);
    }

    /** Finds a single transaction by keyword, type, or date and applies partial or full updates. */
    private String updateSingleTransaction(Long userId, Map<String, String> params) {
        String keyword = params.get("keyword");
        String date = params.get("date");
        String type = params.get("type");

        List<Transaction> candidates;

        if (keyword != null && !keyword.isBlank()) {
            candidates = transactionRepository
                    .findByUser_UserIdAndTransactionNameContaining(userId, keyword);
        } else if (type != null && !type.isBlank()) {
            candidates = transactionRepository
                    .findByUser_UserIdAndTransactionTypeOrderByTransactionDateDesc(userId, type);
        } else if (date != null && !date.isBlank()) {
            List<Transaction> all = transactionRepository.findByUser_UserIdOrderByTransactionDateDesc(userId);
            try {
                LocalDate targetDate = LocalDate.parse(date.trim());
                candidates = all.stream()
                        .filter(t -> t.getTransactionDate() != null
                                && t.getTransactionDate().equals(targetDate))
                        .toList();
            } catch (Exception e) {
                return "I couldn't understand that date format.";
            }
        } else {
            return "I need to know which transaction to update.";
        }

        if (candidates.isEmpty()) {
            return "No transactions found matching your criteria.";
        }

        if (candidates.size() > 1) {
            StringBuilder msg = new StringBuilder();
            msg.append(String.format("Found %d matching transactions. ", candidates.size()));
            msg.append("Please be more specific to target a single transaction.");
            return msg.toString();
        }

        Transaction transaction = candidates.get(0);

        // Collect update fields (skip nulls to preserve existing values)
        String newName = params.get("update_name");
        String newType = params.get("update_type");
        String amountStr = params.get("amount");
        String updateDate = params.get("update_date");
        String newDescription = params.get("update_description") != null ? params.get("update_description") : params.get("description");

        BigDecimal newAmount = null;
        if (amountStr != null && !amountStr.isBlank()) {
            newAmount = AiActionParameters.amount(amountStr);
            if (newAmount == null) {
                return "I couldn't understand that amount.";
            }
        }

        LocalDate newDate = null;
        if (updateDate != null && !updateDate.isBlank()) {
            newDate = AiActionParameters.date(updateDate, null);
        }

        transaction.updateDetails(
                newName,
                newType,
                newAmount,
                newDate,
                newDescription,
                null //Can't update recurring transaction as of now
        );
        Transaction saved = transactionRepository.save(transaction);

        StringBuilder response = new StringBuilder();
        response.append("Updated \"");
        response.append(saved.getTransactionName()).append("\" (").append(saved.getTransactionType()).append(")");
        response.append(" — ");

        if (newName != null) response.append("name changed to \"").append(newName).append("\", ");
        if (newType != null) response.append("category changed to ").append(newType).append(", ");
        if (newAmount != null) response.append("amount changed to $").append(newAmount).append(", ");
        if (newDate != null) response.append("date changed to ").append(newDate).append(", ");
        if (newDescription != null) response.append("description changed to \"").append(newDescription).append("\"");

        response.setLength(response.length() - 2); // Remove trailing comma
        response.append(".");

        return response.toString();
    }

    /** Searches for transactions whose names contain a given keyword. */
    private String searchTransactions(Long userId, Map<String, String> params) {
        String keyword = params.get("keyword");
        List<Transaction> results = transactionRepository.findByUser_UserIdAndTransactionNameContaining(userId, keyword);
        if (results.isEmpty()) {                                  // fall back to description
            results = transactionRepository.findByUser_UserIdAndTransactionDescriptionContaining(userId, keyword);
        }

        if (results.isEmpty()) {
            return "No transactions found matching '" + keyword + "'.";
        }

        StringBuilder sb = new StringBuilder();
        sb.append(String.format("Found %d transactions matching '%s':\n\n", results.size(), keyword));

        for (Transaction t : results.stream().limit(10).toList()) {
            sb.append(String.format("• %s (%s): $%.2f on %s\n",
                    t.getTransactionName(),
                    t.getTransactionType(),
                    t.getTransactionAmount(),
                    t.getTransactionDate()));
        }
        return sb.toString();
    }

    /** Creates a new transaction record with validated parameters. */
    private String createTransaction(Long userId, Map<String, String> params) {
        User user = userRepository.findById(userId).orElseThrow(() -> new IllegalStateException("User not found"));

        String name = params.getOrDefault("name", "Untitled transaction");

        String rawType = params.getOrDefault("type", "Other").trim();
        String type = VALID_CATEGORIES.stream()
                .filter(valid -> valid.equalsIgnoreCase(rawType))
                .findFirst()
                .orElse("Other");

        BigDecimal amount = parseAmount(params.get("amount"));
        if (amount == null) {
            return "I couldn't read an amount from that request, so nothing was added.";
        }

        LocalDate date = parseDate(params.get("date"));
        String description = params.getOrDefault("description", "");

        Transaction saved = transactionRepository.save(
                new Transaction(user, name, type, amount, date, description, false));

        return String.format("Added \"%s\" (%s) for $%.2f on %s.",
                saved.getTransactionName(), saved.getTransactionType(),
                saved.getTransactionAmount(), saved.getTransactionDate());
    }

    /** Deletes a single transaction identified by keyword, type, or date. */
    private String deleteTransaction(Long userId, Map<String, String> params) {
        String keyword = params.get("keyword");
        String date = params.get("date");
        String type = params.get("type");
        boolean deleteAll = "all".equalsIgnoreCase(params.get("match_scope"));

        List<Transaction> candidates;

        if (keyword != null && !keyword.isBlank()) {
            candidates = transactionRepository
                    .findByUser_UserIdAndTransactionNameContaining(userId, keyword);
        } else if (type != null && !type.isBlank()) {
            candidates = transactionRepository
                    .findByUser_UserIdAndTransactionTypeOrderByTransactionDateDesc(userId, type);
        } else if (date != null && !date.isBlank()) {
            List<Transaction> all = transactionRepository.findByUser_UserIdOrderByTransactionDateDesc(userId);
            try {
                LocalDate targetDate = LocalDate.parse(date.trim());
                candidates = all.stream()
                        .filter(t -> t.getTransactionDate() != null
                                && t.getTransactionDate().equals(targetDate))
                        .toList();
            } catch (Exception e) {
                return "I couldn't understand that date format.";
            }
        } else {
            return "I need more information to identify which transaction to delete. Please specify a name, category, or date.";
        }

        if (candidates.isEmpty()) {
            return "No transactions found matching your criteria.";
        }

        // Safety check: only allow deletion of intended transactions after confirmation
        if (candidates.size() > 1 && !deleteAll) {
            return String.format(
                    "Found %d matching transactions. To prevent accidental deletions, please be more specific "
                            + "(e.g., \"delete coffee from yesterday\"), or say \"delete all\" to remove every match.",
                    candidates.size());
        }

        if (deleteAll && candidates.size() > 1) {
            transactionRepository.deleteAll(candidates);
            return String.format("Deleted %d transactions.", candidates.size());
        }

        Transaction toDelete = candidates.get(0);
        transactionRepository.delete(toDelete);

        return String.format("Deleted transaction: \"%s\" (%s) for $%.2f on %s.",
                toDelete.getTransactionName(),
                toDelete.getTransactionType(),
                toDelete.getTransactionAmount(),
                toDelete.getTransactionDate());
    }

    /** Parses amount */
    private BigDecimal parseAmount(String raw) {
        return AiActionParameters.amount(raw);
    }

    /** Parses a string into a LocalDate, falling back to today on parse failure. */
    private LocalDate parseDate(String raw) {
        if (raw == null || raw.isBlank()) return LocalDate.now();
        try {
            return LocalDate.parse(raw);
        } catch (Exception e) {
            return LocalDate.now();
        }
    }
}