// Mirrors the fixture in backend/README.md. Used as a safe fallback when the
// backend isn't reachable so the UI still demos correctly.

export const MOCK_DASHBOARD = {
  accounts: [
    { id: 1, name: "HDFC Savings", type: "bank", balance: 900.0, logo: null },
    { id: 2, name: "SBI Salary", type: "bank", balance: 60000.0, logo: null },
    {
      id: 3,
      name: "HDFC Credit Card",
      type: "credit_card",
      balance: 2500.0,
      logo: null,
    },
  ],
  net_worth: { assets: 60900.0, liabilities: 2500.0, net_worth: 58400.0 },
  monthly: { income: 60000.0, expense: 600.0, savings: 59400.0 },
  top_categories: [
    {
      category__name: "Income",
      category__icon: "salary",
      category__color: "emerald",
      category__isbackground: true,
      total: 60000.0,
    },
    {
      category__name: "Transport",
      category__icon: "transport",
      category__color: "sky",
      category__isbackground: true,
      total: 300.0,
    },
    {
      category__name: "Shopping",
      category__icon: "shopping",
      category__color: "rose",
      category__isbackground: true,
      total: 200.0,
    },
    {
      category__name: "Food",
      category__icon: "food",
      category__color: "amber",
      category__isbackground: true,
      total: 100.0,
    },
  ],
  top_subcategories: [
    {
      subcategory__name: "Uber",
      subcategory__icon: "taxi",
      subcategory__color: "sky",
      subcategory__isbackground: true,
      category__name: "Transport",
      category__icon: "transport",
      category__color: "sky",
      category__isbackground: true,
      total: 300.0,
    },
    {
      subcategory__name: "Clothes",
      subcategory__icon: "clothes",
      subcategory__color: "rose",
      subcategory__isbackground: true,
      category__name: "Shopping",
      category__icon: "shopping",
      category__color: "rose",
      category__isbackground: true,
      total: 200.0,
    },
    {
      subcategory__name: "Snacks",
      subcategory__icon: "snacks",
      subcategory__color: "amber",
      subcategory__isbackground: true,
      category__name: "Food",
      category__icon: "food",
      category__color: "amber",
      category__isbackground: true,
      total: 100.0,
    },
  ],
  person_balances: [
    { person: "Amit", owed_to_me: 0.0, i_owe: 0.0, net: 0.0 },
    { person: "Riya", owed_to_me: 0.0, i_owe: 0.0, net: 0.0 },
  ],
};

export const MOCK_ACCOUNTS = MOCK_DASHBOARD.accounts.map((a) => ({
  id: a.id,
  name: a.name,
  account_type: a.type,
  credit_limit: a.type === "credit_card" ? "150000.00" : null,
  statement_day: a.type === "credit_card" ? 5 : null,
  due_days: 18,
  logo: null,
}));

export const MOCK_PEOPLE = [
  { id: 1, name: "Amit" },
  { id: 2, name: "Riya" },
];

export const MOCK_CATEGORIES = [
  {
    id: 1,
    name: "Income",
    icon: "salary",
    color: "emerald",
    isbackground: true,
    created_at: "2026-04-01T00:00:00Z",
  },
  {
    id: 2,
    name: "Transport",
    icon: "transport",
    color: "sky",
    isbackground: true,
    created_at: "2026-04-01T00:00:00Z",
  },
  {
    id: 3,
    name: "Food",
    icon: "food",
    color: "amber",
    isbackground: true,
    created_at: "2026-04-01T00:00:00Z",
  },
  {
    id: 4,
    name: "Shopping",
    icon: "shopping",
    color: "rose",
    isbackground: true,
    created_at: "2026-04-01T00:00:00Z",
  },
];

export const MOCK_SUBCATEGORIES = [
  {
    id: 1,
    category: 2,
    category_name: "Transport",
    name: "Uber",
    icon: "taxi",
    color: "sky",
    isbackground: true,
  },
  {
    id: 2,
    category: 2,
    category_name: "Transport",
    name: "Bus",
    icon: "bus",
    color: "sky",
    isbackground: true,
  },
  {
    id: 3,
    category: 3,
    category_name: "Food",
    name: "Snacks",
    icon: "snacks",
    color: "amber",
    isbackground: true,
  },
  {
    id: 4,
    category: 4,
    category_name: "Shopping",
    name: "Clothes",
    icon: "clothes",
    color: "rose",
    isbackground: true,
  },
];

export const MOCK_TRANSACTIONS = [
  {
    id: 1,
    account: 2,
    paid_by: null,
    txn_type: "income",
    txn_date: "2026-04-01",
    description: "Salary April",
    amount: "60000.00",
    items: [{ id: 1, name: "Salary", amount: "60000.00", category: 1 }],
  },
  {
    id: 2,
    account: 1,
    paid_by: null,
    txn_type: "expense",
    txn_date: "2026-04-05",
    description: "Uber with friends",
    amount: "300.00",
    items: [
      {
        id: 2,
        name: "Uber ride",
        amount: "200.00",
        category: 2,
        subcategory: 1,
        person: 1,
      },
      {
        id: 3,
        name: "My share",
        amount: "100.00",
        category: 2,
        subcategory: 1,
      },
    ],
  },
];
