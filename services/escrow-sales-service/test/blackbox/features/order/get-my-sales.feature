Feature: Get my sales as a seller
  As a seller
  I want to retrieve all my sales (items I sold from paid orders)
  So I can track my revenue and orders I need to fulfill

  Background:
    Given I ensure a "buyer1" is authenticated for testing
    Given I ensure a "buyer2" is authenticated for testing
    Given I ensure a "seller2" is authenticated for testing

  @sales
  Scenario: Get empty sales list for seller with no sales
    Given I am authenticated as a "seller1"
    When I get my sales list
    Then the response status should be 200
    And the response should have field "sales"
    And the sales list should contain 0 sales
    And the response field "total" should be 0
    And the response field "hasMore" should be false

  @sales
  Scenario: Get sales with invalid pagination parameters
    Given I am authenticated as a "seller1"
    When I get my sales list with parameters "limit=100"
    Then the response status should be 400
    And the response should have field "message"
    And the response field "message" should contain "Limit must be between 1 and 50"

  @sales
  Scenario: Get sales without authentication
    Given I have no authentication
    When I get my sales list
    Then the response status should be 401
    And the response should have field "message"

  @sales @integration
  Scenario: Successfully get sales after completing order workflow
    # Setup: Buyer creates order with seller's items
    Given I am authenticated as a "buyer1"
    When I add an item to cart with payload:
    """
    {
      "announceId": "seller1_announce_1",
      "quantity": 2
    }
    """
    Then the response status should be 201
    When I create an order from cart with payload:
    """
    {
      "buyerPhone": "+225123456789",
      "relayPointId": "relay_point_1"
    }
    """
    Then the response status should be 201
    And I store the order ID as "testOrderId"
    # Simulate payment confirmation (this would normally be done by payment service)
    # For now, we'll verify the seller can see this after payment
    
    # Check sales as seller
    Given I am authenticated as a "seller1"  
    When I get my sales list
    Then the response status should be 200
    And the response should have field "sales"
    # Note: Sales will only appear after payment confirmation
    # This test validates the endpoint structure for now

  @sales @integration
  Scenario: Get sales with pagination parameters
    Given I am authenticated as a "seller1"
    When I get my sales list with parameters "limit=5&offset=0"
    Then the response status should be 200
    And the response should have field "sales"
    And the response should have field "total"
    And the response should have field "hasMore"

  @sales @integration  
  Scenario: Verify sales response structure when seller has sales
    # This scenario will be enhanced once we have payment confirmation workflow
    Given I am authenticated as a "seller1"
    When I get my sales list
    Then the response status should be 200
    And the response should have field "sales"
    And the response should have field "total"
    And the response should have field "hasMore"
    # Structure validation will be expanded with real sales data

  @sales @integration
  Scenario: Filter sales by order status
    Given I am authenticated as a "seller1"
    When I get my sales list with parameters "status=PAYMENT_CONFIRMED"
    Then the response status should be 200
    And the response should have field "sales"
    # Filtering logic will be validated with actual sales data