from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.viewsets import ViewSet

from .services import (
    get_all_account_balances,
    get_monthly_summary,
    get_net_worth,
    get_person_balances,
    get_top_categories,
    get_top_subcategories,
    get_spend_on_people
)


class DashboardViewSet(ViewSet):
    permission_classes = [IsAuthenticated]

    def list(self, request):
        user = request.user
        account_scope = request.query_params.get("account_scope", "all")
        if account_scope not in {"all", "mine", "others"}:
            account_scope = "all"
        return Response({
            "accounts": get_all_account_balances(user, account_scope=account_scope),
            "net_worth": get_net_worth(user, account_scope=account_scope),
            "monthly": get_monthly_summary(user, account_scope=account_scope),
            "top_categories": get_top_categories(user, account_scope=account_scope),
            "top_subcategories": get_top_subcategories(user, account_scope=account_scope),
            "person_balances": get_person_balances(user, account_scope=account_scope),
            "spend_on_people": get_spend_on_people(user, account_scope=account_scope),
        })
