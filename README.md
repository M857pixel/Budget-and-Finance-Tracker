# PocketLedger · Budget and Finance Tracker

PocketLedger is a student software engineering project for tracking personal finances. You can create an account, record or import transactions from CSV, schedule recurring transactions, and track spending against monthly budgets. The AI assistant requires a Mistral API key.

The React and TypeScript frontend lives in [frontend/](frontend/), the Spring Boot API in [backend/](backend/), and the PostgreSQL schema migrations in [supabase/migrations/](supabase/migrations/).

## 1. Clone the project in IntelliJ IDEA

You’ll need IntelliJ IDEA, Git, Java JDK 21, Node.js 24 with npm, and the **final project report**.

1. In IntelliJ, Clone `https://github.com/M857pixel/Budget-and-Finance-Tracker.git` and open the repository root.
2. Set the project SDK to **Java 21** under **File > Project Structure**. If IntelliJ prompts you to import Maven, Right click pom.xml and select Add as Maven Project then load `backend/pom.xml` and let it resolve the dependencies.

## 2. Configure and start the backend

The report supplies `SUPABASE_DB_URL` for the team’s existing Supabase database, along with the other environment variables needed for evaluation. The team manages the database migrations.

Verify that Node.js 24 is installed with `node --version`. If not installed, download from `nodejs.org/en/download`. Ensure IntelliJ has been restarted before continuing.

1. In IntelliJ, open **Run > Edit Configurations**, add an **Application** configuration, and name it `BackendApplication`.
2. Set the main class to `com.pocketledger.BackendApplication`, the JRE to **Java 21**, and the classpath module to the Maven backend module.
3. In **Environment variables**, enter the variables from the final report as name/value entries. Paste the entire JDBC URL as the value of `SUPABASE_DB_URL`. Set `FRONTEND_AUTO_START=false` so you can start Vite separately in step 3.
4. Save and run `BackendApplication`. Open [http://localhost:8080/api/hello](http://localhost:8080/api/hello) to confirm the API is running.

Keep the run configuration local to IntelliJ and keep the report’s credentials out of Git.

## 3. Start the frontend

In IntelliJ’s **Terminal**, run these commands from the repository root:

```bash
cd frontend
npm ci
npm run dev -- --strictPort
```

Open [http://localhost:5173](http://localhost:5173). Keep the backend running in IntelliJ and the frontend running in the Terminal. If either port is busy, free port **8080** for Spring Boot or port **5173** for Vite before restarting the corresponding server.

## 4. Try PocketLedger

Follow the final report’s account and email instructions. Sign in with a test account, then use sample data to add a transaction or set a monthly budget. If the report’s configuration uses development mail, look in the configured `AUTH_DEV_OUTBOX` for verification and password-reset links. With no outbox path set, the backend uses the `pocketledger-mail` folder under Java’s temporary directory.

## Run tests

Run these commands from the repository root:

| Check | Command |
| --- | --- |
| Backend unit and integration tests | `bash backend/mvnw -f backend/pom.xml test` |
| Frontend component tests | `npm --prefix frontend test` |
| Frontend production build | `npm --prefix frontend run build` |
| BDD scenarios for password rules and budgets | `node frontend/features/run-bdd.ts` |

You can also run the backend tests from IntelliJ’s Maven tool window by selecting the backend’s **Lifecycle > test** goal. Run `npm ci` in `frontend/` before the frontend tests or build. The BDD runner tests application rules directly. To check the full system, use the browser to register, verify your account, sign in, and save a transaction or budget against the team’s Supabase database.

## Troubleshooting

| Symptom | What to check |
| --- | --- |
| Backend reports a database connection error | Compare `SUPABASE_DB_URL` in the IntelliJ backend run configuration with the value in the final report. |
| Backend reports a missing table or column | Confirm the configuration uses the report’s database and contact the team if the schema error persists. |
| The page loads but requests fail | Open the frontend at `http://localhost:5173` and check `http://localhost:8080/api/hello`. |
| Signup succeeds but you cannot sign in | Follow the report’s email verification instructions for the configured mail mode. |
| `./bdd` fails on macOS or Linux | Run `node frontend/features/run-bdd.ts` from the repository root with Node.js 24. The `bdd.cmd` wrapper is for Windows. |

## Contributing

Pull the latest `main` before starting a task, work on a feature branch, and open a pull request for teammate review before merging. Keep passwords and API keys out of commits.
