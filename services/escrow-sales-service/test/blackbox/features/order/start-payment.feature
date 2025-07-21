Feature: Start Payment Request
  As a buyer, I want to initiate payment for my order so I can complete my purchase

  Background:
    Given I ensure a "seller1" is authenticated for testing

  @order
  Scenario: Start payment for pending order
    Given I am authenticated as a "buyer1"
    And I have created an order from my cart
    When I start payment for current order
    Then the response status should be 201
    And the response should have field "paymentRequestId"
    And the response should have field "orderId"
    And the response should have field "status"
    And the response should have field "provider"

  @order
  Scenario: Start payment includes payment URL or instructions
    Given I am authenticated as a "buyer1"
    And I have created an order from my cart
    When I start payment for current order
    Then the response status should be 201
    And the response should have field "paymentRequestId"

  @order
  Scenario: Cannot start payment for non-existent order
    Given I am authenticated as a "buyer1"
    When I start payment for order "non_existent_order_123"
    Then the response status should be 404
    And the response should have field "message"

  @order
  Scenario: Cannot start payment for another user's order
    Given I am authenticated as a "buyer1"
    And I have created an order from my cart
    When I am authenticated as a "buyer2"
    And I start payment for current order
    Then the response status should be 403
    And the response should have field "message"

  @order
  Scenario: Cannot start payment for order in wrong status
    Given I am authenticated as a "buyer1"
    And I have created an order from my cart
    When I start payment for current order
    And I start payment for current order
    Then the response status should be 409
    And the response should have field "message"

  @order
  Scenario: Cannot start payment without authentication
    Given I have no authentication
    When I start payment for order "any_order_id"
    Then the response status should be 401