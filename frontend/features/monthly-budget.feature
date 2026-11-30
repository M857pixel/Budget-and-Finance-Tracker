Feature: PocketLedger monthly budget breakdown

  Scenario: Spending reduces the remaining budget
    Given my monthly budget is $100 and I spent $35
    When I calculate the remaining budget
    Then the remaining budget is $65
