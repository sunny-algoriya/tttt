ACCOUNT_BEHAVIOR = {
    "bank": {
        "expense": "debit",
        "income": "credit",
    },
    "wallet": {
        "expense": "debit",
        "income": "credit",
    },
    "credit_card": {
        "expense": "credit",   # increases debt
        "income": "debit",     # reduces debt
    }
}