Feature: Get Order Details
  As a buyer, I want to view specific order details so I can check status, items, and payment information

  Background:
    Given I ensure a "seller1" is authenticated for testing

  @order
  Scenario: Get order details for my order
    Given I am authenticated as a "buyer1"
    And I have created an order from my cart
    When I get details of current order
    Then the response status should be 200
    And the response should have field "orderId"
    And the response should have field "buyerId"
    And the response should have field "status"
    And the response should have field "totalAmount"
    And the response should have field "items"
    And the response should have field "buyerPhone"
    And the response should have field "buyerEmail"
    And the response should have field "relayPointId"
    And the response field "buyerId" should be "my_user_id"

  @order
  Scenario: Get order details shows correct item information
    Given I am authenticated as a "buyer1"
    And I have added an item to my cart with announceId "seller1_order_details_test" and quantity 3
    And I have created an order from my cart
    When I get details of current order
    Then the response status should be 200
    And the response should have field "items"
    And the order items should have field "announceId"
    And the order items should have field "quantity"
    And the order items should have field "unitPrice"
    And the order items should have field "sellerId"

  @order
  Scenario: Cannot get details of non-existent order
    Given I am authenticated as a "buyer1"
    When I get details of non-existent order with ID "non_existent_order_123"
    Then the response status should be 404
    And the response should have field "message"

  @order
  Scenario: Cannot get details of another user's order
    Given I am authenticated as a "buyer1"
    And I have created an order from my cart
    When I am authenticated as a "buyer2"
    And I get details of order "seller1_order_other_user_test"
    Then the response status should be 404
    And the response should have field "message"

  @order
  Scenario: Cannot get order details without authentication
    Given I have no authentication
    When I get details of order "any_order_id"
    Then the response status should be 401