Feature: Create Negotiation Coupon
  As a seller, I want to create discount coupons to accept negotiated prices from buyers

  Background:
    Given I ensure a "seller1" is authenticated for testing
    And I ensure a "buyer1" is authenticated for testing

  @coupon @critical
  Scenario: Create negotiation coupon with agreed price
    Given I am authenticated as a "buyer1"
    And I have started a negotiation for announce "seller1_announce_coupon_123" with price 12000000
    When I am authenticated as a "seller1"
    And I create a negotiation coupon with payload:
    """
    {
      "finalPrice": 12000000
    }
    """
    Then the response status should be 201
    And the response should have field "couponId"
    And the response should have field "code"
    And the response should have field "finalPrice"
    And the response should have field "expiresAt"
    And the response field "finalPrice" should be 12000000
    And the coupon code should match pattern "NEGO-"

  @coupon
  Scenario: Create negotiation coupon with lower price than proposed
    Given I am authenticated as a "buyer1"
    And I have started a negotiation for announce "seller1_announce_coupon_lower" with price 15000000
    When I am authenticated as a "seller1"
    And I create a negotiation coupon with payload:
    """
    {
      "finalPrice": 10000000
    }
    """
    Then the response status should be 201
    And the response field "finalPrice" should be 10000000

  @coupon
  Scenario: Create negotiation coupon with minimal payload (auto expiration)
    Given I am authenticated as a "buyer1"
    And I have started a negotiation for announce "seller1_announce_coupon_minimal" with price 8000000
    When I am authenticated as a "seller1"
    And I create a negotiation coupon with payload:
    """
    {
      "finalPrice": 8000000
    }
    """
    Then the response status should be 201
    And the response should have field "expiresAt"
    And the coupon should expire in 7 days

  @coupon
  Scenario: Cannot create coupon with price higher than original announce price
    Given I am authenticated as a "buyer1"
    And I have started a negotiation for announce "seller1_announce_coupon_higher" with price 10000000
    When I am authenticated as a "seller1"
    And I create a negotiation coupon with payload:
    """
    {
      "finalPrice": 50000000
    }
    """
    Then the response status should be 409
    And the response should have field "message"

  @coupon
  Scenario: Cannot create coupon with invalid price - zero
    Given I am authenticated as a "buyer1"
    And I have started a negotiation for announce "seller1_announce_coupon_zero" with price 10000000
    When I am authenticated as a "seller1"
    And I create a negotiation coupon with payload:
    """
    {
      "finalPrice": 0
    }
    """
    Then the response status should be 400
    And the response should have field "message"

  @coupon
  Scenario: Cannot create coupon with invalid price - negative
    Given I am authenticated as a "buyer1"
    And I have started a negotiation for announce "seller1_announce_coupon_negative" with price 10000000
    When I am authenticated as a "seller1"
    And I create a negotiation coupon with payload:
    """
    {
      "finalPrice": -5000000
    }
    """
    Then the response status should be 400
    And the response should have field "message"

  @coupon
  Scenario: Cannot create coupon as buyer (unauthorized)
    Given I am authenticated as a "buyer1"
    And I have started a negotiation for announce "seller1_announce_coupon_buyer_auth" with price 10000000
    When I create a negotiation coupon with payload:
    """
    {
      "finalPrice": 10000000
    }
    """
    Then the response status should be 403
    And the response should have field "message"

  @coupon
  Scenario: Cannot create coupon for non-existent negotiation
    Given I am authenticated as a "seller1"
    When I create a negotiation coupon for negotiation "non_existent_negotiation" with payload:
    """
    {
      "finalPrice": 10000000
    }
    """
    Then the response status should be 404
    And the response should have field "message"

  @coupon
  Scenario: Cannot create coupon without authentication
    Given I am authenticated as a "buyer1"
    And I have started a negotiation for announce "seller1_announce_coupon_unauth" with price 10000000
    When I have no authentication
    And I create a negotiation coupon with payload:
    """
    {
      "finalPrice": 10000000
    }
    """
    Then the response status should be 401

  @coupon @unified-logic
  Scenario: Creating second coupon updates existing coupon intelligently
    Given I am authenticated as a "buyer1"
    And I have started a negotiation for announce "seller1_announce_coupon_update" with price 15000000
    When I am authenticated as a "seller1"
    And I create a negotiation coupon with payload:
    """
    {
      "finalPrice": 15000000
    }
    """
    Then the response status should be 201
    And the response should have field "isUpdate"
    And the response field "isUpdate" should be false
    And the response field "version" should be 1
    And the response field "message" should contain "New coupon created"
    When I create a negotiation coupon with payload:
    """
    {
      "finalPrice": 12000000
    }
    """
    Then the response status should be 201
    And the response should have field "isUpdate"
    And the response field "isUpdate" should be true
    And the response field "version" should be 2
    And the response field "finalPrice" should be 12000000
    And the response field "message" should contain "Existing coupon updated"