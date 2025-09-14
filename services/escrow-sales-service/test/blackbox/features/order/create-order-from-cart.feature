Feature: Create Order from Cart
  As a buyer, I want to create an order from my cart items so I can proceed with payment and delivery

  Background:
    Given I ensure a "seller1" is authenticated for testing

  @order @critical
  Scenario: Create order from cart with valid items
    Given I am authenticated as a "buyer1"
    And I have added an item to my cart with announceId "seller1_order_test_1" and quantity 2
    When I create an order from cart with payload:
    """
    {
      "buyerPhone": "+237670123456",
      "relayPointId": "relay_point_downtown"
    }
    """
    Then the response status should be 201
    And the response should have field "orderId"
    And the response should have field "buyerId"
    And the response should have field "totalAmount"
    And the response should have field "totalItems"
    And the response should have field "uniqueSellers"
    And the response should have field "status"
    And the response field "status" should be "PENDING"
    And the response field "totalItems" should be 2

  @order
  Scenario: Create order from cart with multiple items from different sellers
    Given I am authenticated as a "buyer1"
    And I have multiple items in my cart from different sellers
    When I create an order from cart with payload:
    """
    {
      "buyerPhone": "+237670123456",
      "relayPointId": "relay_point_downtown"
    }
    """
    Then the response status should be 201
    And the response should have field "uniqueSellers"
    And the response field "totalItems" should be 4

  @order
  Scenario: Create order from cart with coupon applied
    Given I am authenticated as a "buyer1"
    And I have started a negotiation for announce "seller1_order_coupon_test" with price 15000000
    And I am authenticated as a "seller1"
    And I have created a coupon for current negotiation with price 12000000
    And I am authenticated as a "buyer1"
    And I add an item to cart with payload:
    """
    {
      "announceId": "seller1_order_coupon_test",
      "quantity": 1,
      "couponId": "@currentCouponId"
    }
    """
    When I create an order from cart with payload:
    """
    {
      "buyerPhone": "+237670123456",
      "relayPointId": "relay_point_downtown"
    }
    """
    Then the response status should be 201
    And the response should have field "totalAmount"

  @order
  Scenario: Cannot create order with missing buyer phone
    Given I am authenticated as a "buyer1"
    And I have added an item to my cart with announceId "seller1_order_validation_test" and quantity 1
    When I create an order from cart with payload:
    """
    {
      "relayPointId": "relay_point_downtown"
    }
    """
    Then the response status should be 400
    And the response should have field "message"

  @order
  Scenario: Cannot create order with empty buyer phone
    Given I am authenticated as a "buyer1"
    And I have added an item to my cart with announceId "seller1_order_validation_test" and quantity 1
    When I create an order from cart with payload:
    """
    {
      "buyerPhone": "",
      "relayPointId": "relay_point_downtown"
    }
    """
    Then the response status should be 400
    And the response should have field "message"

  @order
  Scenario: Cannot create order with missing relay point
    Given I am authenticated as a "buyer1"
    And I have added an item to my cart with announceId "seller1_order_validation_test" and quantity 1
    When I create an order from cart with payload:
    """
    {
      "buyerPhone": "+237670123456"
    }
    """
    Then the response status should be 400
    And the response should have field "message"

  @order
  Scenario: Cannot create order from empty cart
    Given I am authenticated as a "buyer1"
    When I create an order from cart with payload:
    """
    {
      "buyerPhone": "+237670123456",
      "relayPointId": "relay_point_downtown"
    }
    """
    Then the response status should be 404
    And the response should have field "message"

  @order
  Scenario: Cannot create order without authentication
    Given I have no authentication
    When I create an order from cart with payload:
    """
    {
      "buyerPhone": "+237670123456",
      "relayPointId": "relay_point_downtown"
    }
    """
    Then the response status should be 401

  @order @edge-case
  Scenario: Order with single seller shows correct uniqueSellers and sellerItemsCount
    Given I am authenticated as a "buyer1"
    And I have added an item to my cart with announceId "seller1_order_single_seller" and quantity 2
    And I add another item to my cart with announceId "seller1_order_single_seller_2" and quantity 3
    When I create an order from cart with payload:
    """
    {
      "buyerPhone": "+237670123456",
      "relayPointId": "relay_point_test"
    }
    """
    Then the response status should be 201
    And the response should have field "uniqueSellers"
    And the response field "uniqueSellers" should be an array with 1 items
    And the unique sellers should contain "3"
    And the response should have field "sellerItemsCount"
    And the seller items count should have "3" with value 2

  @order @edge-case
  Scenario: Order with multiple sellers shows correct distribution
    Given I am authenticated as a "buyer1"
    And I have multiple items in my cart from different sellers
    When I create an order from cart with payload:
    """
    {
      "buyerPhone": "+237670123456",
      "relayPointId": "relay_point_test"
    }
    """
    Then the response status should be 201
    And the response should have field "uniqueSellers"
    And the response field "uniqueSellers" should be an array with 2 items
    And the unique sellers should contain "3"
    And the unique sellers should contain "4"
    And the response should have field "sellerItemsCount"
    And the seller items count should have "3" with value 1
    And the seller items count should have "4" with value 1

  @order @edge-case
  Scenario: Order with cart fusion creates correct seller counts
    Given I am authenticated as a "buyer1"
    And I have added an item to my cart with announceId "seller1_order_fusion_test" and quantity 2
    And I add another item to my cart with announceId "seller1_order_fusion_test" and quantity 3
    When I create an order from cart with payload:
    """
    {
      "buyerPhone": "+237670123456",
      "relayPointId": "relay_point_test"
    }
    """
    Then the response status should be 201
    And the response should have field "uniqueSellers"
    And the response field "uniqueSellers" should be an array with 1 items
    And the unique sellers should contain "3"
    And the response should have field "sellerItemsCount"
    And the seller items count should have "3" with value 1
    And the response field "totalItems" should be 5

  @order @edge-case
  Scenario: Order with coupon preserves correct seller mapping
    Given I am authenticated as a "buyer1"
    And I have started a negotiation for announce "seller1_order_coupon_edge" with price 20000000
    And I am authenticated as a "seller1"
    And I have created a coupon for current negotiation with price 15000000
    And I am authenticated as a "buyer1"
    And I add an item to cart with payload:
    """
    {
      "announceId": "seller1_order_coupon_edge",
      "quantity": 2,
      "couponId": "@currentCouponId"
    }
    """
    When I create an order from cart with payload:
    """
    {
      "buyerPhone": "+237670123456",
      "relayPointId": "relay_point_test"
    }
    """
    Then the response status should be 201
    And the response should have field "uniqueSellers"
    And the response field "uniqueSellers" should be an array with 1 items
    And the unique sellers should contain "3"
    And the response should have field "sellerItemsCount"
    And the seller items count should have "3" with value 1

  @order @edge-case
  Scenario: Order with complex multi-seller multi-announce scenario
    Given I am authenticated as a "buyer1"
    # Vendeur 1: 2 annonces dont 1 avec coupon et qty>2
    And I have started a negotiation for announce "seller1_complex_coupon_test" with price 20000000
    And I am authenticated as a "seller1"
    And I have created a coupon for current negotiation with price 15000000
    And I am authenticated as a "buyer1"
    And I add an item to cart with payload:
    """
    {
      "announceId": "seller1_complex_coupon_test",
      "quantity": 3,
      "couponId": "@currentCouponId"
    }
    """
    And I add another item to my cart with announceId "seller1_complex_regular_test" and quantity 2
    # Vendeur 2: 3 annonces avec qty 1, 3, 5
    And I add another item to my cart with announceId "seller2_complex_test_1" and quantity 1
    And I add another item to my cart with announceId "seller2_complex_test_2" and quantity 3
    And I add another item to my cart with announceId "seller2_complex_test_3" and quantity 5
    When I create an order from cart with payload:
    """
    {
      "buyerPhone": "+237670123456",
      "relayPointId": "relay_point_test"
    }
    """
    Then the response status should be 201
    And the response should have field "uniqueSellers"
    And the response field "uniqueSellers" should be an array with 2 items
    And the unique sellers should contain "3"
    And the unique sellers should contain "4"
    And the response should have field "sellerItemsCount"
    And the seller items count should have "3" with value 2
    And the seller items count should have "4" with value 3
    And the response field "totalItems" should be 14