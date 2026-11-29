/**
 *      Immutable container for an AI-classified action name and its flat parameter map.
 *      e.g. {"action":"CREATE_TRANSACTION","parameters":{"name":"Coffee",...}}
 */

package com.pocketledger.service;

import java.util.Map;

public record AiActionClassification(String action, Map<String, String> parameters) {}