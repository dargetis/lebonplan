Feature: Get My Orders
  As a buyer, I want to view my order history so I can track my purchases and their status

  Background:
    Given I ensure a "seller1" is authenticated for testing

  @order
  Scenario: Get my orders list with default pagination
    Given I am authenticated as a "buyer1"
    And I have created an order from my cart
    When I get my orders list
    Then the response status should be 200
    And the response should have field "orders"
    And the response should have field "pagination"
    And the pagination should have field "total" with numeric value 1
    And the pagination should have field "limit" with numeric value 20
    And the pagination should have field "offset" with numeric value 0

  @order
  Scenario: Get my orders list with custom pagination
    Given I am authenticated as a "buyer1"
    And I have created an order from my cart
    When I get my orders list with parameters "limit=5&offset=0"
    Then the response status should be 200
    And the response should have field "orders"
    And the response should have field "pagination"
    And the pagination should have field "limit" with numeric value 5
    And the pagination should have field "offset" with numeric value 0

  @order
  Scenario: Get empty orders list for new buyer
    Given I am authenticated as a "buyer2"
    When I get my orders list
    Then the response status should be 200
    And the response should have field "orders"
    And the response field "orders" should be an array with 0 items
    And the pagination should have field "total" with numeric value 0

  @order
  Scenario: Cannot get orders with invalid limit (too high)
    Given I am authenticated as a "buyer1"
    When I get my orders list with parameters "limit=100"
    Then the response status should be 400
    And the response should have field "message"

  @order
  Scenario: Cannot get orders with invalid limit (too low)
    Given I am authenticated as a "buyer1"
    When I get my orders list with parameters "limit=0"
    Then the response status should be 400
    And the response should have field "message"

  @order
  Scenario: Cannot get orders with negative offset
    Given I am authenticated as a "buyer1"
    When I get my orders list with parameters "offset=-1"
    Then the response status should be 400
    And the response should have field "message"

  @order
  Scenario: Cannot get orders without authentication
    Given I have no authentication
    When I get my orders list
    Then the response status should be 401