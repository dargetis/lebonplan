Feature: Get My Cart
  As a buyer, I want to view my cart contents to see what items I have selected for purchase

  Background:
    Given I ensure a "seller1" is authenticated for testing

  @cart @critical
  Scenario: Get empty cart
    Given I am authenticated as a "buyer1"
    When I get my cart
    Then the response status should be 200
    And the response should have field "cartId"
    And the response should have field "buyerId"
    And the response should have field "items"
    And the response field "items" should be an array
    And the response should have field "isEmpty"
    And the response field "isEmpty" should be true

  @cart
  Scenario: Get cart with single item
    Given I am authenticated as a "buyer1"
    And I have added an item to my cart with announceId "single_item_test"
    When I get my cart
    Then the response status should be 200
    And the response should have field "cartId"
    And the response field "items" should be an array with at least 1 items
    And the response field "isEmpty" should be false
    And the response should have field "totalItems"
    And the response should have field "totalAmount"

  @cart
  Scenario: Get cart with multiple items
    Given I am authenticated as a "buyer1"
    And I have added an item to my cart with announceId "multi_item_test_1"
    And I have added an item to my cart with announceId "multi_item_test_2"
    When I get my cart
    Then the response status should be 200
    And the response field "items" should be an array with at least 2 items
    And the response field "isEmpty" should be false

  @cart
  Scenario: Cart items contain required fields
    Given I am authenticated as a "buyer1"
    And I have added an item to my cart with announceId "field_validation_test"
    When I get my cart
    Then the response status should be 200
    And the cart items should have field "id"
    And the cart items should have field "announceId"
    And the cart items should have field "announceTitle"
    And the cart items should have field "quantity"
    And the cart items should have field "unitPrice"
    And the cart items should have field "totalPrice"

  @cart
  Scenario: Cannot get cart without authentication
    Given I have no authentication
    When I get my cart
    Then the response status should be 401