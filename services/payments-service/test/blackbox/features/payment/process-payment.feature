Feature: Process Payment
  As a user, I want to process payments so I can complete my purchases

  Background:
    Given I ensure a "buyer1" is authenticated for testing

  @payment @critical
  Scenario: Process payment successfully
    Given I am authenticated as a "buyer1"
    When I process a payment with payload:
    """
    {
      "orderId": "order_123",
      "amount": 50000,
      "currency": "XAF",
      "method": "orange_money"
    }
    """
    Then the response status should be 201
    And the response should have field "transactionId"
    And the response should have field "status"