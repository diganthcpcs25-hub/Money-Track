import { useEffect, useState } from "react";
import "./App.css";
import { apiRequest } from "./services/api";

const expenseCategories = [
  "Food", "Groceries", "Snacks", "Travel", "Bus", "Metro",
  "Fuel", "Education", "Rent", "Electricity", "Healthcare",
  "Shopping", "Entertainment", "Other Expenses"
];

const incomeCategories = [
  "Pocket Money", "Salary", "Freelancing", "Business",
  "Investment Returns", "Gifts", "Other Income"
];

function getToday() {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function App() {
  const [transactions, setTransactions] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [toastMessage, setToastMessage] = useState("");

  useEffect(() => {
    if (!toastMessage) return;

    const timer = setTimeout(() => setToastMessage(""), 2000);
    return () => clearTimeout(timer);
  }, [toastMessage]);

  const [activeTab, setActiveTab] = useState("Home");

  const [type, setType] = useState("expense");
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState("Food");
  const [classification, setClassification] = useState("needs");
  const [paymentMethod, setPaymentMethod] = useState("UPI");
  const [merchant, setMerchant] = useState("");
  const [description, setDescription] = useState("");
  const [date, setDate] = useState(getToday());
  const [editingId, setEditingId] = useState(null);

  const [search, setSearch] = useState("");
  const [historyType, setHistoryType] = useState("all");
  const [historyClassification, setHistoryClassification] = useState("all");
  const [reportPeriod, setReportPeriod] = useState("all");

  const [monthlyBudget, setMonthlyBudget] = useState(() =>
    Number(localStorage.getItem("moneytrack_monthly_budget") || 30667)
  );

  const [dailyLimit, setDailyLimit] = useState(() =>
    Number(localStorage.getItem("moneytrack_daily_limit") || 150)
  );

  // Load transactions from MongoDB
  useEffect(() => {
    async function loadTransactions() {
      try {
        const result = await apiRequest("/transactions");

        const formattedTransactions = (result.transactions || []).map((t) => ({
          ...t,
          id: t._id,
          date: String(t.date).slice(0, 10),
        }));

        const sortedTransactions = [...formattedTransactions].sort(
  (a, b) =>
  new Date(b.date) - new Date(a.date) ||
  new Date(b.createdAt) - new Date(a.createdAt)
);

setTransactions(sortedTransactions);
        console.log("Transactions loaded from MongoDB");
      } catch (error) {
        console.error("Unable to load transactions:", error);
        setToastMessage("Unable to load transactions. Please refresh and try again.");
      } finally {
        setIsLoading(false);
      }
    }

    loadTransactions();
  }, []);

  useEffect(() => {
    localStorage.setItem("moneytrack_monthly_budget", String(monthlyBudget));
  }, [monthlyBudget]);

  useEffect(() => {
    localStorage.setItem("moneytrack_daily_limit", String(dailyLimit));
  }, [dailyLimit]);

  const money = (value) =>
    "₹" + Number(value || 0).toLocaleString("en-IN");

  const totalIncome = transactions
    .filter((t) => t.type === "income")
    .reduce((sum, t) => sum + Number(t.amount), 0);

  const totalExpenses = transactions
    .filter((t) => t.type === "expense")
    .reduce((sum, t) => sum + Number(t.amount), 0);

  const balance = totalIncome - totalExpenses;

  const todayExpenses = transactions
    .filter((t) => t.type === "expense" && t.date === getToday())
    .reduce((sum, t) => sum + Number(t.amount), 0);

  const todayCount = transactions.filter(
    (t) => t.type === "expense" && t.date === getToday()
  ).length;

  const needs = transactions
    .filter((t) => t.type === "expense" && t.classification === "needs")
    .reduce((sum, t) => sum + Number(t.amount), 0);

  const wants = transactions
    .filter((t) => t.type === "expense" && t.classification === "wants")
    .reduce((sum, t) => sum + Number(t.amount), 0);

  const unnecessary = transactions
    .filter((t) => t.type === "expense" && t.classification === "unnecessary")
    .reduce((sum, t) => sum + Number(t.amount), 0);

  const percentage = (value) => {
    if (totalExpenses === 0) return 0;
    return Math.round((value / totalExpenses) * 100);
  };

  function openAddScreen(selectedType = "expense") {
    setType(selectedType);
    setCategory(
      selectedType === "expense" ? "Food" : "Pocket Money"
    );
    setEditingId(null);
    setAmount("");
    setMerchant("");
    setDescription("");
    setDate(getToday());
    setClassification("needs");
    setPaymentMethod("UPI");
    setActiveTab("Add");
  }

  // Save a new transaction or update an existing one in MongoDB
  async function saveTransaction(event) {
    event.preventDefault();

    if (!amount || Number(amount) <= 0) {
      alert("Please enter a valid amount.");
      return;
    }

    const transaction = {
      amount: Number(amount),
      type,
      category,
      ...(type === "expense" ? { classification } : {}),
      paymentMethod,
      merchant,
      description,
      date,
    };

    try {
      if (editingId) {
        await apiRequest(`/transactions/${editingId}`, {
          method: "PUT",
          body: JSON.stringify(transaction),
        });
      } else {
        await apiRequest("/transactions", {
          method: "POST",
          body: JSON.stringify(transaction),
        });
      }

      const result = await apiRequest("/transactions");

      const formattedTransactions = (result.transactions || []).map((t) => ({
  ...t,
  id: t._id,
  date: String(t.date).slice(0, 10),
}));

const sortedTransactions = [...formattedTransactions].sort(
  (a, b) =>
  new Date(b.date) - new Date(a.date) ||
  new Date(b.createdAt) - new Date(a.createdAt)
);

setTransactions(sortedTransactions);

      const wasEditing = Boolean(editingId);
      setEditingId(null);
      setActiveTab("Home");
      setToastMessage(
        wasEditing
          ? "Transaction updated successfully ✓"
          : "Transaction added successfully ✓"
      );
    } catch (error) {
      console.error("Save transaction error:", error);
      alert("Unable to save transaction: " + error.message);
    }
  }

  function editTransaction(transaction) {
    setEditingId(transaction.id);
    setType(transaction.type);
    setAmount(transaction.amount);
    setCategory(transaction.category);
    setClassification(transaction.classification || "needs");
    setPaymentMethod(transaction.paymentMethod || "UPI");
    setMerchant(transaction.merchant || "");
    setDescription(transaction.description || "");
    setDate(transaction.date);
    setActiveTab("Add");
  }

  // Delete a transaction from MongoDB
  async function deleteTransaction(id) {
    if (!window.confirm("Are you sure you want to delete this transaction?")) {
      return;
    }

    try {
      await apiRequest(`/transactions/${id}`, {
        method: "DELETE",
      });

      setTransactions((previous) =>
        previous.filter((t) => t.id !== id)
      );

      alert("Transaction deleted successfully!");
    } catch (error) {
      console.error("Delete transaction error:", error);
      alert("Unable to delete transaction: " + error.message);
    }
  }

  const filteredTransactions = transactions.filter((t) => {
    const searchText = search.toLowerCase();

    const matchesSearch =
      String(t.category || "").toLowerCase().includes(searchText) ||
      String(t.merchant || "").toLowerCase().includes(searchText) ||
      String(t.description || "").toLowerCase().includes(searchText) ||
      String(t.amount).includes(searchText);

    const matchesType =
      historyType === "all" || t.type === historyType;

    const matchesClassification =
      historyClassification === "all" ||
      t.classification === historyClassification;

    return matchesSearch && matchesType && matchesClassification;
  });

  function renderDashboard() {
    return (
      <>
        <div className="welcome-section">
          <div>
            <p>Welcome back</p>
            <h2>MoneyTrack Dashboard</h2>
            <span>Here's your financial overview</span>
          </div>

          <button
            className="header-add-button"
            onClick={() => openAddScreen("expense")}
          >
            + Add
          </button>
        </div>

        <div className="balance-card">
          <div className="balance-card-top">
            <span>Available Balance</span>
            <span className="balance-symbol">₹</span>
          </div>

          <h1>{money(balance)}</h1>
          <p className="balance-caption">Your current balance</p>

          <div className="balance-details">
            <div>
              <span>Total Income</span>
              <strong>{money(totalIncome)}</strong>
            </div>

            <div>
              <span>Total Expenses</span>
              <strong>{money(totalExpenses)}</strong>
            </div>
          </div>
        </div>

        <section className="dashboard-section">
          <div className="section-heading">
            <h3>Today's Spending</h3>
          </div>

          <div className="today-card">
            <div>
              <span>Total spent today</span>
              <h2>{money(todayExpenses)}</h2>
            </div>

            <div className="today-indicator">
              <span className="today-icon">◷</span>
              <strong>{todayCount}</strong>
              <span>Transactions</span>
            </div>
          </div>
        </section>

        <section className="dashboard-section">
          <div className="section-heading">
            <h3>Expense Classification</h3>
          </div>

          <div className="classification-grid">
            <div className="classification-card needs-card">
              <div className="classification-icon">N</div>
              <p>Needs</p>
              <h3>{money(needs)}</h3>
              <div className="progress-track">
                <div
                  className="progress-fill"
                  style={{ width: `${percentage(needs)}%` }}
                />
              </div>
              <small>{percentage(needs)}% of expenses</small>
            </div>

            <div className="classification-card wants-card">
              <div className="classification-icon">W</div>
              <p>Wants</p>
              <h3>{money(wants)}</h3>
              <div className="progress-track">
                <div
                  className="progress-fill"
                  style={{ width: `${percentage(wants)}%` }}
                />
              </div>
              <small>{percentage(wants)}% of expenses</small>
            </div>

            <div className="classification-card avoid-card">
              <div className="classification-icon">A</div>
              <p>Avoidable</p>
              <h3>{money(unnecessary)}</h3>
              <div className="progress-track">
                <div
                  className="progress-fill"
                  style={{ width: `${percentage(unnecessary)}%` }}
                />
              </div>
              <small>{percentage(unnecessary)}% of expenses</small>
            </div>
          </div>
        </section>

        <section className="dashboard-section">
          <div className="section-heading">
            <h3>Recent Transactions</h3>
            <button onClick={() => setActiveTab("History")}>
              View All
            </button>
          </div>

          <div className="transactions-list">
            {transactions.length === 0 ? (
              <div className="empty-message">
                No transactions yet. Add your first transaction.
              </div>
            ) : (
              transactions.slice(0, 5).map((t) => (
                <div className="transaction-item" key={t.id}>
                  <div
                    className={`transaction-icon ${
                      t.type === "income" ? "income-icon" : "expense-icon"
                    }`}
                  >
                    {t.type === "income" ? "↗" : "↙"}
                  </div>

                  <div className="transaction-info">
                    <h4>{t.category}</h4>
                    <p>
                      {t.merchant || t.description || t.date}
                    </p>
                  </div>

                  <strong
                    className={
                      t.type === "income" ? "income-text" : "expense-text"
                    }
                  >
                    {t.type === "income" ? "+" : "-"}
                    {money(t.amount)}
                  </strong>
                </div>
              ))
            )}
          </div>
        </section>
      </>
    );
  }

  function renderAddScreen() {
    return (
      <div className="form-container">
        <h2>{editingId ? "Edit Transaction" : "Add Transaction"}</h2>

        <div className="type-selector">
          <button
            type="button"
            className={
              type === "expense" ? "selected expense-button" : ""
            }
            onClick={() => {
              setType("expense");
              setCategory("Food");
            }}
          >
            Expense
          </button>

          <button
            type="button"
            className={
              type === "income" ? "selected income-button" : ""
            }
            onClick={() => {
              setType("income");
              setCategory("Pocket Money");
            }}
          >
            Income
          </button>
        </div>

        <form onSubmit={saveTransaction}>
          <label>Amount (₹)</label>
          <input
            type="number"
            min="0.01"
            step="0.01"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="Enter amount"
            required
          />

          <div className="quick-amounts">
            {[50, 100, 200, 500, 1000].map((value) => (
              <button
                type="button"
                key={value}
                onClick={() => setAmount(String(value))}
              >
                ₹{value.toLocaleString("en-IN")}
              </button>
            ))}
          </div>

          <label>Category</label>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
          >
            {(type === "expense"
              ? expenseCategories
              : incomeCategories
            ).map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>

          {type === "expense" && (
            <>
              <label>Classification</label>
              <select
                value={classification}
                onChange={(e) => setClassification(e.target.value)}
              >
                <option value="needs">Need - Essential</option>
                <option value="wants">Want - Lifestyle</option>
                <option value="unnecessary">
                  Avoidable - Unnecessary
                </option>
              </select>
            </>
          )}

          <label>Payment Method</label>
          <select
            value={paymentMethod}
            onChange={(e) => setPaymentMethod(e.target.value)}
          >
            <option>UPI</option>
            <option>Cash</option>
            <option>Credit Card</option>
            <option>Debit Card</option>
            <option>Other</option>
          </select>

          <label>
            {type === "expense"
              ? "Merchant / Paid To"
              : "Source / Received From"}
          </label>

          <input
            value={merchant}
            onChange={(e) => setMerchant(e.target.value)}
            placeholder="Optional"
          />

          <label>Date</label>
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            required
          />

          <label>Notes</label>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Add a note (optional)"
          />

          <button className="save-button" type="submit">
            {editingId ? "Update Transaction" : "Save Transaction"}
          </button>
        </form>
      </div>
    );
  }

  function renderReports() {
    const now = new Date();

    const reportTransactions = transactions.filter((t) => {
      const transactionDate = new Date(`${t.date}T00:00:00`);

      if (reportPeriod === "all") return true;

      if (reportPeriod === "month") {
        return transactionDate.getMonth() === now.getMonth() &&
          transactionDate.getFullYear() === now.getFullYear();
      }

      if (reportPeriod === "lastMonth") {
        const lastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
        return transactionDate.getMonth() === lastMonth.getMonth() &&
          transactionDate.getFullYear() === lastMonth.getFullYear();
      }

      if (reportPeriod === "threeMonths") {
        return transactionDate >= new Date(now.getFullYear(), now.getMonth() - 2, 1) &&
          transactionDate <= now;
      }

      if (reportPeriod === "sixMonths") {
        return transactionDate >= new Date(now.getFullYear(), now.getMonth() - 5, 1) &&
          transactionDate <= now;
      }

      if (reportPeriod === "year") {
        return transactionDate.getFullYear() === now.getFullYear();
      }

      return true;
    });

    const expenseTransactions = reportTransactions.filter(
      (t) => t.type === "expense"
    );

    const incomeTransactions = reportTransactions.filter(
      (t) => t.type === "income"
    );

    const reportExpenses = expenseTransactions.reduce(
      (sum, t) => sum + Number(t.amount || 0), 0
    );

    const reportIncome = incomeTransactions.reduce(
      (sum, t) => sum + Number(t.amount || 0), 0
    );

    const expenseCount = expenseTransactions.length;

    const categoryMap = {};

    expenseTransactions.forEach((t) => {
      const name = t.category || "Uncategorised";

      if (!categoryMap[name]) {
        categoryMap[name] = { amount: 0, count: 0 };
      }

      categoryMap[name].amount += Number(t.amount || 0);
      categoryMap[name].count += 1;
    });

    const categoryRows = Object.entries(categoryMap)
      .map(([name, data]) => ({ name, ...data }))
      .sort((a, b) => b.amount - a.amount);

    const categoryColors = [
      "#5140e8", "#08aec4", "#10b981", "#f59e0b",
      "#e83e8c", "#8b5cf6", "#64748b", "#ef4444"
    ];

    let donutPosition = 0;

    const donutParts = categoryRows.map((item, index) => {
      const start = donutPosition;
      const portion = reportExpenses
        ? (item.amount / reportExpenses) * 100
        : 0;

      donutPosition += portion;

      return `${categoryColors[index % categoryColors.length]} ${start}% ${donutPosition}%`;
    });

    const donutBackground = donutParts.length
      ? `conic-gradient(${donutParts.join(", ")})`
      : "#e9edf3";

    const classificationTotals = {
      needs: 0,
      wants: 0,
      unnecessary: 0
    };

    expenseTransactions.forEach((t) => {
      const key = t.classification || "needs";

      if (classificationTotals[key] !== undefined) {
        classificationTotals[key] += Number(t.amount || 0);
      }
    });

    const activeDayMap = {};

    expenseTransactions.forEach((t) => {
      if (!t.date) return;

      activeDayMap[t.date] =
        (activeDayMap[t.date] || 0) + Number(t.amount || 0);
    });

    const activeDays = Object.entries(activeDayMap)
      .map(([date, amount]) => ({ date, amount }))
      .sort((a, b) => a.date.localeCompare(b.date));

    const dailyAverage = activeDays.length
      ? reportExpenses / activeDays.length
      : 0;

    const firstDate = activeDays.length
      ? new Date(`${activeDays[0].date}T00:00:00`)
      : now;

    const lastDate = activeDays.length
      ? new Date(`${activeDays[activeDays.length - 1].date}T00:00:00`)
      : now;

    const spanDays = Math.max(
      1,
      Math.floor((lastDate - firstDate) / 86400000) + 1
    );

    const weeklyAverage =
      reportExpenses / Math.max(1, Math.ceil(spanDays / 7));

    const averagePerTransaction = expenseCount
      ? reportExpenses / expenseCount
      : 0;

    const withinLimitDays = activeDays.filter(
      (day) => day.amount <= dailyLimit
    ).length;

    const exceededDays = activeDays.filter(
      (day) => day.amount > dailyLimit
    ).length;

    const currentMonthExpenses = transactions
      .filter((t) => {
        const d = new Date(`${t.date}T00:00:00`);

        return t.type === "expense" &&
          d.getMonth() === now.getMonth() &&
          d.getFullYear() === now.getFullYear();
      })
      .reduce((sum, t) => sum + Number(t.amount || 0), 0);

    const budgetUsed = monthlyBudget
      ? Math.min(100, (currentMonthExpenses / monthlyBudget) * 100)
      : 0;

    const budgetRemaining = monthlyBudget - currentMonthExpenses;

    const topDates = [...activeDays]
      .sort((a, b) => b.amount - a.amount)
      .slice(0, 4);

    const weekMap = {};

    activeDays.forEach((day) => {
      const d = new Date(`${day.date}T00:00:00`);
      const monday = new Date(d);

      monday.setDate(d.getDate() - ((d.getDay() + 6) % 7));

      const key = monday.toISOString().slice(0, 10);

      if (!weekMap[key]) {
        weekMap[key] = { amount: 0, count: 0 };
      }

      weekMap[key].amount += day.amount;

      weekMap[key].count += expenseTransactions.filter(
        (t) => t.date === day.date
      ).length;
    });

    const weeklyRows = Object.entries(weekMap)
      .sort((a, b) => a[0].localeCompare(b[0]))
      .slice(-6);

    const monthlyMap = {};

    [...incomeTransactions, ...expenseTransactions].forEach((t) => {
      if (!t.date) return;

      const key = t.date.slice(0, 7);

      if (!monthlyMap[key]) {
        monthlyMap[key] = { income: 0, expense: 0 };
      }

      monthlyMap[key][t.type === "income" ? "income" : "expense"] +=
        Number(t.amount || 0);
    });

    const monthlyRows = Object.entries(monthlyMap)
      .sort((a, b) => a[0].localeCompare(b[0]))
      .slice(-2);

    const highestExpenses = [...expenseTransactions]
      .sort((a, b) => Number(b.amount) - Number(a.amount))
      .slice(0, 5);

    const dateLabel = (value) =>
      new Date(`${value}T00:00:00`).toLocaleDateString("en-IN", {
        weekday: "short",
        day: "numeric",
        month: "short"
      });

    const monthLabel = (value) =>
      new Date(`${value}-01T00:00:00`).toLocaleDateString("en-IN", {
        month: "short",
        year: "numeric"
      });

    return (
      <div className="reports-screen detailed-reports">
        <h2>Financial Reports</h2>
        <p className="reports-subtitle">
          A detailed picture of your spending habits.
        </p>

        <div className="report-filter">
          <label>Select Period</label>
          <select
            value={reportPeriod}
            onChange={(e) => setReportPeriod(e.target.value)}
          >
            <option value="all">All Time</option>
            <option value="month">This Month</option>
            <option value="lastMonth">Last Month</option>
            <option value="threeMonths">Last 3 Months</option>
            <option value="sixMonths">Last 6 Months</option>
            <option value="year">This Year</option>
          </select>
        </div>

        <section className="report-section">
          <h3>Average Spending</h3>

          <div className="report-three-grid">
            <div>
              <span>DAILY AVG</span>
              <strong>{money(dailyAverage)}</strong>
              <small>/ active day</small>
            </div>

            <div>
              <span>WEEKLY AVG</span>
              <strong>{money(weeklyAverage)}</strong>
              <small>/ week</small>
            </div>

            <div>
              <span>PER TXN</span>
              <strong>{money(averagePerTransaction)}</strong>
              <small>/ transaction</small>
            </div>
          </div>
        </section>

        <section className="report-section">
          <div className="report-heading-row">
            <h3>Budget Performance</h3>
            <strong className="report-green">
              {Math.round(budgetUsed)}% Used
            </strong>
          </div>

          <div className="report-budget-labels">
            <span>
              Target Budget<br />
              <b>{money(monthlyBudget)}</b>
            </span>

            <span>
              Remaining<br />
              <b className={budgetRemaining < 0 ? "expense-text" : "report-green"}>
                {money(budgetRemaining)}
              </b>
            </span>
          </div>

          <div className="report-track">
            <div style={{ width: `${budgetUsed}%` }} />
          </div>

          <label className="report-edit-label">
            Monthly budget (₹)
            <input
              type="number"
              min="0"
              value={monthlyBudget}
              onChange={(e) =>
                setMonthlyBudget(Math.max(0, Number(e.target.value)))
              }
            />
          </label>

          <small className="report-note">
            Budget usage is based on the current calendar month.
          </small>
        </section>

        <section className="report-section">
          <div className="report-heading-row">
            <h3>Daily Limit Performance</h3>
            <span>Limit: {money(dailyLimit)}/day</span>
          </div>

          <label className="report-edit-label">
            Daily spending limit (₹)
            <input
              type="number"
              min="0"
              value={dailyLimit}
              onChange={(e) =>
                setDailyLimit(Math.max(0, Number(e.target.value)))
              }
            />
          </label>

          <div className="report-two-grid">
            <div className="report-limit-good">
              <span>WITHIN LIMIT</span>
              <strong>{withinLimitDays} days</strong>
            </div>

            <div className="report-limit-bad">
              <span>EXCEEDED</span>
              <strong>{exceededDays} days</strong>
            </div>
          </div>

          <small className="report-note">
            Counts days with at least one expense in the selected period.
          </small>
        </section>

        <section className="report-section">
          <div className="report-heading-row">
            <h3>Spending by Category</h3>
            <span>{categoryRows.length} active</span>
          </div>

          <div className="report-donut-wrap">
            <div
              className="report-donut"
              style={{ background: donutBackground }}
            >
              <div>
                <small>TOTAL SPENT</small>
                <strong>{money(reportExpenses)}</strong>
                <span>{categoryRows.length} categories</span>
              </div>
            </div>
          </div>

          <div className="report-legend">
            {categoryRows.slice(0, 6).map((item, index) => (
              <div key={item.name}>
                <i
                  style={{
                    background: categoryColors[index % categoryColors.length]
                  }}
                />
                <span>{item.name}</span>
                <b>
                  {reportExpenses
                    ? Math.round(item.amount / reportExpenses * 100)
                    : 0}%
                </b>
              </div>
            ))}
          </div>

          <div className="report-category-list">
            {categoryRows.map((item, index) => (
              <div className="report-category-detail" key={item.name}>
                <div>
                  <strong>{item.name}</strong>
                  <span>
                    {item.count} txn{item.count === 1 ? "" : "s"}
                  </span>
                  <b>{money(item.amount)}</b>
                  <em>
                    {reportExpenses
                      ? Math.round(item.amount / reportExpenses * 100)
                      : 0}%
                  </em>
                </div>

                <div className="report-track">
                  <div
                    style={{
                      width: `${reportExpenses
                        ? item.amount / reportExpenses * 100
                        : 0}%`,
                      background: categoryColors[index % categoryColors.length]
                    }}
                  />
                </div>
              </div>
            ))}

            {!categoryRows.length && <p>No expense data available.</p>}
          </div>
        </section>

        <section className="report-section">
          <div className="report-heading-row">
            <h3>Spending Behaviour</h3>
            <span>Needs / Wants / Avoidable</span>
          </div>

          <div className="report-behaviour-bar">
            <i
              style={{
                width: `${reportExpenses
                  ? classificationTotals.needs / reportExpenses * 100
                  : 0}%`
              }}
            />

            <i
              style={{
                width: `${reportExpenses
                  ? classificationTotals.wants / reportExpenses * 100
                  : 0}%`
              }}
            />

            <i
              style={{
                width: `${reportExpenses
                  ? classificationTotals.unnecessary / reportExpenses * 100
                  : 0}%`
              }}
            />
          </div>

          <div className="report-three-grid report-behaviour-grid">
            <div>
              <span>● Needs</span>
              <strong>{money(classificationTotals.needs)}</strong>
              <small>
                {reportExpenses
                  ? Math.round(classificationTotals.needs / reportExpenses * 100)
                  : 0}%
              </small>
            </div>

            <div>
              <span>● Wants</span>
              <strong>{money(classificationTotals.wants)}</strong>
              <small>
                {reportExpenses
                  ? Math.round(classificationTotals.wants / reportExpenses * 100)
                  : 0}%
              </small>
            </div>

            <div>
              <span>● Avoidable</span>
              <strong>{money(classificationTotals.unnecessary)}</strong>
              <small>
                {reportExpenses
                  ? Math.round(classificationTotals.unnecessary / reportExpenses * 100)
                  : 0}%
              </small>
            </div>
          </div>
        </section>

        <section className="report-section report-unnecessary">
          <div className="report-heading-row">
            <h3>Unnecessary Spending</h3>
            <strong className="expense-text">
              {money(classificationTotals.unnecessary)}
            </strong>
          </div>

          <div className="report-two-grid">
            <div>
              <span>TRANSACTIONS</span>
              <strong>
                {expenseTransactions.filter(
                  (t) => t.classification === "unnecessary"
                ).length}
              </strong>
            </div>

            <div>
              <span>AVERAGE PER TXN</span>
              <strong>
                {money((() => {
                  const list = expenseTransactions.filter(
                    (t) => t.classification === "unnecessary"
                  );

                  return list.length
                    ? classificationTotals.unnecessary / list.length
                    : 0;
                })())}
              </strong>
            </div>
          </div>

          <p className="report-small-heading">OCCURRED IN CATEGORIES</p>

          <div className="report-pills">
            {Object.entries(
              expenseTransactions
                .filter((t) => t.classification === "unnecessary")
                .reduce((acc, t) => {
                  const name = t.category || "Uncategorised";
                  acc[name] = (acc[name] || 0) + Number(t.amount || 0);
                  return acc;
                }, {})
            )
              .sort((a, b) => b[1] - a[1])
              .map(([name, value]) => (
                <span key={name}>
                  {name}: {money(value)}
                </span>
              ))}

            {!expenseTransactions.some(
              (t) => t.classification === "unnecessary"
            ) && <span>None recorded</span>}
          </div>
        </section>

        <section className="report-section">
          <div className="report-heading-row">
            <h3>Daily Spending Breakdown</h3>
            <span>{activeDays.length} active days</span>
          </div>

          <div className="report-daily-bars">
            {activeDays.slice(-14).map((day) => (
              <div
                key={day.date}
                title={`${dateLabel(day.date)}: ${money(day.amount)}`}
              >
                <i
                  style={{
                    height: `${Math.max(
                      5,
                      day.amount /
                      Math.max(1, ...activeDays.map((x) => x.amount)) * 100
                    )}%`,
                    background:
                      day.amount === Math.max(...activeDays.map((x) => x.amount))
                        ? "#f51d55"
                        : "#5140e8"
                  }}
                />

                <small>{day.date.slice(8, 10)}</small>
              </div>
            ))}

            {!activeDays.length && <p>No daily spending data yet.</p>}
          </div>

          <p className="report-small-heading">TOP SPENDING DATES</p>

          <div className="report-top-dates">
            {topDates.map((day) => (
              <div key={day.date}>
                <strong>{dateLabel(day.date)}</strong>
                <b>{money(day.amount)}</b>
              </div>
            ))}
          </div>
        </section>

        <section className="report-section">
          <div className="report-heading-row">
            <h3>Weekly Spending Trend</h3>
            <span>{weeklyRows.length} weeks</span>
          </div>

          {weeklyRows.map(([week, data], index) => (
            <div className="report-week-row" key={week}>
              <div>
                <strong>Week {index + 1}</strong>
                <b>
                  {money(data.amount)} <small>({data.count} txns)</small>
                </b>
              </div>

              <div className="report-track">
                <div
                  style={{
                    width: `${Math.max(
                      2,
                      data.amount /
                      Math.max(1, ...weeklyRows.map((x) => x[1].amount)) * 100
                    )}%`
                  }}
                />
              </div>
            </div>
          ))}

          {!weeklyRows.length && <p>No weekly spending data yet.</p>}
        </section>

        <section className="report-section">
          <div className="report-heading-row">
            <h3>Monthly Income vs Expenses</h3>
            <span>Last {monthlyRows.length} months</span>
          </div>

          {monthlyRows.map(([month, data]) => (
            <div className="report-month-card" key={month}>
              <div>
                <strong>{monthLabel(month)}</strong>
                <b
                  className={
                    data.income - data.expense < 0
                      ? "expense-text"
                      : "report-green"
                  }
                >
                  Net: {money(data.income - data.expense)}
                </b>
              </div>

              <div className="report-month-values">
                <span>
                  Income <b>{money(data.income)}</b>
                </span>
                <span>
                  Expense <b>{money(data.expense)}</b>
                </span>
              </div>
            </div>
          ))}

          {!monthlyRows.length && <p>No monthly data available.</p>}
        </section>

        <section className="report-section">
          <div className="report-heading-row">
            <h3>Highest Individual Expenses</h3>
            <span>Top 5</span>
          </div>

          {highestExpenses.map((t) => (
            <div className="report-highest" key={t.id}>
              <div>
                <strong>{t.category || "Uncategorised"}</strong>
                <p>
                  {t.merchant ? `${t.merchant} · ` : ""}
                  {t.date} · {t.paymentMethod || "Other"}
                </p>
              </div>

              <strong className="expense-text">{money(t.amount)}</strong>
            </div>
          ))}

          {!highestExpenses.length && <p>No expenses available.</p>}
        </section>

        <section className="report-section report-final-summary">
          <div>
            <span>Total Income</span>
            <strong className="income-text">{money(reportIncome)}</strong>
          </div>

          <div>
            <span>Total Expenses</span>
            <strong className="expense-text">{money(reportExpenses)}</strong>
          </div>

          <div>
            <span>Net Balance</span>
            <strong>{money(reportIncome - reportExpenses)}</strong>
          </div>

          <div>
            <span>Total Transactions</span>
            <strong>{reportTransactions.length}</strong>
          </div>
        </section>
      </div>
    );
  }

  function exportTransactions() {
    if (transactions.length === 0) {
      alert("There are no transactions to export.");
      return;
    }

    const headers = [
      "Date",
      "Type",
      "Category",
      "Amount",
      "Classification",
      "Payment Method",
      "Merchant",
      "Notes"
    ];

    const rows = transactions.map((t) => [
      t.date,
      t.type,
      t.category,
      t.amount,
      t.classification || "",
      t.paymentMethod || "",
      t.merchant || "",
      t.description || ""
    ]);

    const csv = [headers, ...rows]
      .map((row) =>
        row.map((value) =>
          `"${String(value).replace(/"/g, '""')}"`
        ).join(",")
      )
      .join("\n");

    const blob = new Blob(["\uFEFF" + csv], {
      type: "text/csv;charset=utf-8;"
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "MoneyTrack_Transactions.csv";
    link.click();

    URL.revokeObjectURL(url);
  }

  // Delete all transactions from MongoDB
  async function clearAllTransactions() {
    if (transactions.length === 0) {
      alert("There are no transactions to delete.");
      return;
    }

    const confirmed = window.confirm(
      "Are you sure you want to delete all transactions? This cannot be undone from the app."
    );

    if (!confirmed) return;

    try {
      await Promise.all(
        transactions.map((t) =>
          apiRequest(`/transactions/${t.id}`, {
            method: "DELETE",
          })
        )
      );

      setTransactions([]);
      alert("All transactions have been deleted.");
    } catch (error) {
      console.error("Clear transactions error:", error);

      // Reload from server in case some deletions succeeded
      try {
        const result = await apiRequest("/transactions");

        const formattedTransactions = (result.transactions || []).map((t) => ({
  ...t,
  id: t._id,
  date: String(t.date).slice(0, 10),
}));

const sortedTransactions = [...formattedTransactions].sort(
  (a, b) =>
  new Date(b.date) - new Date(a.date) ||
  new Date(b.createdAt) - new Date(a.createdAt)
);

setTransactions(sortedTransactions);
      } catch (reloadError) {
        console.error("Unable to reload transactions:", reloadError);
      }

      alert("Some transactions may not have been deleted: " + error.message);
    }
  }

  function renderSettings() {
    return (
      <div className="settings-screen">
        <h2>Settings</h2>
        <p className="settings-subtitle">
          Manage your MoneyTrack preferences.
        </p>

        <section className="settings-card">
          <h3>Budget Settings</h3>
          <p>Set your spending limits.</p>

          <label>Monthly Budget (₹)</label>
          <input
            type="number"
            min="0"
            value={monthlyBudget}
            onChange={(e) =>
              setMonthlyBudget(Math.max(0, Number(e.target.value)))
            }
          />

          <label>Daily Spending Limit (₹)</label>
          <input
            type="number"
            min="0"
            value={dailyLimit}
            onChange={(e) =>
              setDailyLimit(Math.max(0, Number(e.target.value)))
            }
          />

          <small>Your changes are saved automatically.</small>
        </section>

        <section className="settings-card">
          <h3>Data Management</h3>
          <p>Manage your transaction records.</p>

          <div className="settings-data-row">
            <div>
              <strong>Total Transactions</strong>
              <span>Your saved records</span>
            </div>

            <strong>{transactions.length}</strong>
          </div>

          <button
            className="settings-primary-button"
            onClick={exportTransactions}
          >
            Export Transactions (CSV)
          </button>

          <button
            className="settings-danger-button"
            onClick={clearAllTransactions}
          >
            Clear All Transactions
          </button>
        </section>

        <section className="settings-card">
          <h3>About MoneyTrack Pro</h3>

          <div className="settings-data-row">
            <span>Application</span>
            <strong>MoneyTrack Pro</strong>
          </div>

          <div className="settings-data-row">
            <span>Version</span>
            <strong>1.0.0</strong>
          </div>

          <div className="settings-data-row">
            <span>Currency</span>
            <strong>Indian Rupee (₹)</strong>
          </div>
        </section>
      </div>
    );
  }

  function renderHistory() {
    return (
      <div className="history-screen">
        <h2>Transaction History</h2>
        <p>{filteredTransactions.length} transactions found</p>

        <input
          className="history-search"
          placeholder="Search category, merchant, note or amount..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />

        <div className="history-filters">
          <select
            value={historyType}
            onChange={(e) => setHistoryType(e.target.value)}
          >
            <option value="all">All Transactions</option>
            <option value="expense">Expenses</option>
            <option value="income">Income</option>
          </select>

          <select
            value={historyClassification}
            onChange={(e) =>
              setHistoryClassification(e.target.value)
            }
          >
            <option value="all">All Classifications</option>
            <option value="needs">Needs</option>
            <option value="wants">Wants</option>
            <option value="unnecessary">Avoidable</option>
          </select>
        </div>

        {filteredTransactions.length === 0 ? (
          <div className="empty-history">
            <h3>No transactions found</h3>
            <p>Try changing your search or filters.</p>
          </div>
        ) : (
          filteredTransactions.map((t) => (
            <div className="history-card" key={t.id}>
              <div className="history-card-top">
                <div>
                  <strong>{t.category}</strong>
                  <p>
                    {t.merchant ||
                      t.description ||
                      "No additional details"}
                  </p>
                  <small>{t.date}</small>
                </div>

                <strong
                  className={
                    t.type === "income" ? "income-text" : "expense-text"
                  }
                >
                  {t.type === "income" ? "+" : "-"}
                  {money(t.amount)}
                </strong>
              </div>

              <div className="history-card-bottom">
                <span>
                  {t.type === "income"
                    ? "Income"
                    : t.classification || "Expense"}
                </span>

                <div>
                  <button onClick={() => editTransaction(t)}>
                    Edit
                  </button>

                  <button onClick={() => deleteTransaction(t.id)}>
                    Delete
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    );
  }

  return (
    <div className="app-container">
      <header className="top-header">
        <div className="brand-icon">₹</div>

        <div>
          <h1>MoneyTrack Pro</h1>
          <p>Manage your money better</p>
        </div>
      </header>

      <main className="main-content">
        {isLoading ? (
          <div
            role="status"
            aria-live="polite"
            style={{
              minHeight: "55vh",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              gap: "12px",
              color: "#5140e8",
              fontWeight: 600,
            }}
          >
            <div
              style={{
                width: "34px",
                height: "34px",
                border: "4px solid #e7e5ff",
                borderTop: "4px solid #5140e8",
                borderRadius: "50%",
                animation: "moneytrack-spin 0.8s linear infinite",
              }}
            />
            <span>Loading your transactions...</span>
            <style>{`@keyframes moneytrack-spin { to { transform: rotate(360deg); } }`}</style>
          </div>
        ) : (
          <>
            {activeTab === "Home" && renderDashboard()}
            {activeTab === "Add" && renderAddScreen()}
            {activeTab === "History" && renderHistory()}
            {activeTab === "Reports" && renderReports()}
            {activeTab === "Settings" && renderSettings()}
          </>
        )}
      </main>

      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          style={{
            position: "fixed",
            left: "50%",
            bottom: "90px",
            transform: "translateX(-50%)",
            zIndex: 1000,
            padding: "12px 18px",
            borderRadius: "10px",
            background: "#202124",
            color: "#ffffff",
            boxShadow: "0 4px 16px rgba(0,0,0,0.2)",
            fontSize: "14px",
            fontWeight: 600,
            textAlign: "center",
            maxWidth: "calc(100% - 32px)",
          }}
        >
          {toastMessage}
        </div>
      )}

      <nav className="bottom-navigation">
        {[
          ["Home", "⌂"],
          ["History", "▤"],
          ["Add", "+"],
          ["Reports", "▥"],
          ["Settings", "⚙"]
        ].map(([tab, icon]) => (
          <button
            key={tab}
            className={activeTab === tab ? "active" : ""}
            onClick={() => {
              if (tab === "Add") {
                openAddScreen("expense");
              } else {
                setActiveTab(tab);
              }
            }}
          >
            <span>{icon}</span>
            <small>{tab}</small>
          </button>
        ))}
      </nav>
    </div>
  );
}

export default App;