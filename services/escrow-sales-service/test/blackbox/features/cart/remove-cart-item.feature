Feature: Remove Cart Item
  As a buyer, I want to remove items from my cart to modify my selection before purchase

  Background:
    Given I ensure a "seller1" is authenticated for testing

  @cart
  Scenario: Remove existing item from cart
    Given I am authenticated as a "buyer1"
    And I have added an item to my cart with announceId "remove_test_item"
    When I remove item from cart with announceId "remove_test_item"
    Then the response status should be 200
    And the response should have field "cartId"
    And the response should have field "removedItemId"
    And the response should have field "announceId"

  @cart
  Scenario: Remove item with specific coupon
    Given I am authenticated as a "buyer1"
    And I have added an item to my cart with announceId "coupon_remove_test"
    When I remove item from cart with announceId "coupon_remove_test" and couponId "specific_coupon"
    Then the response status should be 200
    And the response should have field "removedItemId"

  @cart
  Scenario: Cannot remove non-existent item
    Given I am authenticated as a "buyer1"
    When I remove item from cart with announceId "non_existent_item"
    Then the response status should be 404
    And the response should have field "message"

  @cart
  Scenario: Cannot remove item with invalid announceId
    Given I am authenticated as a "buyer1"
    When I remove item from cart with announceId "invalid-format-123"
    Then the response status should be 404
    And the response should have field "message"

  @cart
  Scenario: Cannot remove item without authentication
    Given I have no authentication
    When I remove item from cart with announceId "any_announce_id"
    Then the response status should be 401

  @cart
  Scenario: Remove item from another user's cart should fail
    Given I am authenticated as a "buyer1"
    And I have added an item to my cart with announceId "seller1_cross_user_test"
    When I am authenticated as a "buyer2"
    And I remove item from cart with announceId "seller1_cross_user_test"
    Then the response status should be 404
    And the response should have field "message"