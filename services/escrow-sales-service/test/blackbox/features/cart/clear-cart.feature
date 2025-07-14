Feature: Clear Cart
  As a buyer, I want to clear all items from my cart to start fresh with my selection

  Background:
    Given I ensure a "seller1" is authenticated for testing

  @cart @critical @todo
  Scenario: Clear cart with items (placeholder implementation)
    Given I am authenticated as a "buyer1"
    And I have added an item to my cart with announceId "seller1_clear_test_1"
    And I have added an item to my cart with announceId "seller1_clear_test_2"
    When I clear my cart
    Then the response status should be 200
    And the response should have field "message"
    And the response field "message" should contain "placeholder"

  @cart
  Scenario: Clear empty cart
    Given I am authenticated as a "buyer1"
    When I clear my cart
    Then the response status should be 200
    And the response should have field "message"

  @cart
  Scenario: Verify cart is empty after clearing
    Given I am authenticated as a "buyer1"
    And I have added an item to my cart with announceId "verify_clear_test"
    When I clear my cart
    Then the response status should be 200
    When I get my cart
    Then the response status should be 200
    And the response field "isEmpty" should be true
    And the response field "totalItems" should be 0

  @cart
  Scenario: Cannot clear cart without authentication
    Given I have no authentication
    When I clear my cart
    Then the response status should be 401

  @cart
  Scenario: Clear cart operation is idempotent
    Given I am authenticated as a "buyer1"
    When I clear my cart
    Then the response status should be 200
    When I clear my cart
    Then the response status should be 200
    And the response should have field "message"