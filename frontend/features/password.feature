Feature: Password requirements during account creation

  Scenario: A password needs a symbol
    When I check the password "Password1"
    Then only the symbol requirement is unmet
