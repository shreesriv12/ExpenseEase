import "dotenv/config";
import { app } from "./app.js";
import { processDueRecurringExpenses } from "./services/recurringExpenses.js";

app.listen(process.env.PORT || 3001, () => {
  console.info("ExpenseEase API ready");
  const processRecurring = () => {
    processDueRecurringExpenses().catch((error) =>
      console.error("Recurring expense processing failed", error),
    );
  };
  processRecurring();
  setInterval(processRecurring, 60 * 60 * 1000);
});
