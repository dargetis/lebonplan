Feature: Add Item to Cart
  As a buyer, I want to add seller items to my cart so I can collect multiple items before purchase

  Background:
    Given I ensure a "seller1" is authenticated for testing

  @cart @critical
  Scenario: Add seller item to cart successfully
    Given I am authenticated as a "buyer1"
    When I add an item to cart with payload:
    """
    {
      "announceId": "seller1_announce_123",
      "quantity": 2
    }
    """
    Then the response status should be 201
    And the response should have field "cartId"
    And the response should have field "itemId"
    And the response should have field "totalItems"

  @cart
  Scenario: Add item to cart with minimal payload (default quantity)
    Given I am authenticated as a "buyer1"
    When I add an item to cart with payload:
    """
    {
      "announceId": "announce_789"
    }
    """
    Then the response status should be 201
    And the response should have field "cartId"
    And the response should have field "itemId"

  @cart
  Scenario: Add item to cart with coupon
    Given I am authenticated as a "buyer1"
    And I have started a negotiation for announce "seller1_cart_coupon_test" with price 15000000
    And I am authenticated as a "seller1"
    And I have created a coupon for current negotiation with price 14000000
    When I am authenticated as a "buyer1"
    And I add an item to cart with payload:
    """
    {
      "announceId": "seller1_cart_coupon_test",
      "quantity": 1,
      "couponId": "@currentCouponId"
    }
    """
    Then the response status should be 201
    And the response should have field "cartId"
    And the response should have field "totalItems"

  @cart
  Scenario: Cannot add item without required announceId
    Given I am authenticated as a "buyer1"
    When I add an item to cart with payload:
    """
    {
      "quantity": 1
    }
    """
    Then the response status should be 400
    And the response should have field "message"

  @cart
  Scenario: Cannot add item with empty announceId
    Given I am authenticated as a "buyer1"
    When I add an item to cart with payload:
    """
    {
      "announceId": "",
      "quantity": 1
    }
    """
    Then the response status should be 400
    And the response should have field "message"

  @cart
  Scenario: Cannot add item to cart without authentication
    Given I have no authentication
    When I add an item to cart with payload:
    """
    {
      "announceId": "announce_123",
      "quantity": 1
    }
    """
    Then the response status should be 401

  @cart
  Scenario: Cannot add own item to cart (self-purchase prevention)
    Given I am authenticated as a "buyer1"
    When I add an item to cart with payload:
    """
    {
      "announceId": "buyer1_own_announce",
      "quantity": 1
    }
    """
    Then the response status should be 409
    And the response should have field "message"

  @cart
  Scenario: Cannot add non-existent item to cart
    Given I am authenticated as a "buyer1"
    When I add an item to cart with payload:
    """
    {
      "announceId": "NOT_FOUND_announce",
      "quantity": 1
    }
    """
    Then the response status should be 404
    And the response should have field "message"

  @cart
  Scenario: Cannot exceed cart limit (10 items maximum)
    Given I am authenticated as a "buyer1"
    And I have 10 different items in my cart
    When I add an item to cart with payload:
    """
    {
      "announceId": "seller1_announce_11th",
      "quantity": 1
    }
    """
    Then the response status should be 409
    And the response should have field "message"

  @cart
  Scenario: Cannot add item with invalid quantity (below minimum)
    Given I am authenticated as a "buyer1"
    When I add an item to cart with payload:
    """
    {
      "announceId": "seller1_announce_123",
      "quantity": 0
    }
    """
    Then the response status should be 400
    And the response should have field "message"

  @cart
  Scenario: Cannot add item with invalid quantity (above maximum)
    Given I am authenticated as a "buyer1"
    When I add an item to cart with payload:
    """
    {
      "announceId": "seller1_announce_123",
      "quantity": 100
    }
    """
    Then the response status should be 400
    And the response should have field "message"

  @cart
  Scenario: Add same item twice should merge quantities
    Given I am authenticated as a "buyer1"
    And I have added an item to my cart with announceId "seller1_merge_test" and quantity 2
    When I add an item to cart with payload:
    """
    {
      "announceId": "seller1_merge_test",
      "quantity": 3
    }
    """
    Then the response status should be 201
    And the cart should contain "seller1_merge_test" with quantity 5