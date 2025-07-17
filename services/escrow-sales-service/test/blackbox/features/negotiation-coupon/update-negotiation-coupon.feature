Feature: Update Negotiation Coupon
  As a seller, I want to update coupon details to modify prices or expiration dates after initial creation

  Background:
    Given I ensure a "seller1" is authenticated for testing
    And I ensure a "buyer1" is authenticated for testing

  @coupon @critical @put-endpoint
  Scenario: Update negotiation coupon price via PUT endpoint
    Given I am authenticated as a "buyer1"
    And I have started a negotiation for announce "seller1_announce_update_coupon_price" with price 15000000
    And I am authenticated as a "seller1"
    And I have created a coupon for current negotiation with price 15000000
    When I update negotiation coupon with payload:
    """
    {
      "finalPrice": 12000000,
      "reason": "Seller offered additional discount"
    }
    """
    Then the response status should be 200
    And the response should have field "couponId"
    And the response should have field "finalPrice"
    And the response should have field "version"
    And the response field "finalPrice" should be 12000000
    And the response field "message" should contain "Coupon updated successfully"
    And the coupon version should be incremented

  @coupon
  Scenario: Update negotiation coupon expiration date
    Given I am authenticated as a "buyer1"
    And I have started a negotiation for announce "seller1_announce_update_coupon_expiry" with price 14000000
    And I am authenticated as a "seller1"
    And I have created a coupon for current negotiation with price 14000000
    When I update negotiation coupon with payload:
    """
    {
      "expiresAt": "2026-01-15T23:59:59Z",
      "updateReason": "Extended validity period"
    }
    """
    Then the response status should be 200
    And the response should have field "expiresAt"
    And the response field "expiresAt" should contain "2026-01-15"

  @coupon
  Scenario: Update both price and expiration with reason
    Given I am authenticated as a "buyer1"
    And I have started a negotiation for announce "seller1_announce_update_coupon_both" with price 20000000
    And I am authenticated as a "seller1"
    And I have created a coupon for current negotiation with price 18000000
    When I update negotiation coupon with payload:
    """
    {
      "finalPrice": 16000000,
      "expiresAt": "2025-12-25T23:59:59Z",
      "updateReason": "Christmas special discount with extended validity"
    }
    """
    Then the response status should be 200
    And the response field "finalPrice" should be 16000000
    And the response field "expiresAt" should contain "2025-12-25"

  @coupon
  Scenario: Cannot update coupon with price higher than original announce price
    Given I am authenticated as a "buyer1"
    And I have started a negotiation for announce "seller1_announce_update_coupon_higher" with price 12000000
    And I am authenticated as a "seller1"
    And I have created a coupon for current negotiation with price 12000000
    When I update negotiation coupon with payload:
    """
    {
      "finalPrice": 50000000,
      "updateReason": "Attempt to increase price beyond limit"
    }
    """
    Then the response status should be 400
    And the response should have field "message"

  @coupon
  Scenario: Cannot update coupon with invalid price - zero
    Given I am authenticated as a "buyer1"
    And I have started a negotiation for announce "seller1_announce_update_coupon_zero" with price 10000000
    And I am authenticated as a "seller1"
    And I have created a coupon for current negotiation with price 10000000
    When I update negotiation coupon with payload:
    """
    {
      "finalPrice": 0,
      "updateReason": "Testing zero price"
    }
    """
    Then the response status should be 400
    And the response should have field "message"

  @coupon
  Scenario: Cannot update coupon as buyer (unauthorized)
    Given I am authenticated as a "buyer1"
    And I have started a negotiation for announce "seller1_announce_update_coupon_buyer" with price 11000000
    And I am authenticated as a "seller1"
    And I have created a coupon for current negotiation with price 11000000
    When I am authenticated as a "buyer1"
    And I update negotiation coupon with payload:
    """
    {
      "finalPrice": 9000000,
      "updateReason": "Buyer trying to update coupon"
    }
    """
    Then the response status should be 403
    And the response should have field "message"

  @coupon
  Scenario: Cannot update non-existent coupon
    Given I am authenticated as a "buyer1"
    And I have started a negotiation for announce "seller1_announce_update_no_coupon" with price 13000000
    When I am authenticated as a "seller1"
    And I update negotiation coupon with payload:
    """
    {
      "finalPrice": 12000000,
      "updateReason": "Updating non-existent coupon"
    }
    """
    Then the response status should be 404
    And the response should have field "message"

  @coupon
  Scenario: Cannot update coupon without authentication
    Given I am authenticated as a "buyer1"
    And I have started a negotiation for announce "seller1_announce_update_coupon_no_auth" with price 17000000
    And I am authenticated as a "seller1"
    And I have created a coupon for current negotiation with price 17000000
    When I have no authentication
    And I update negotiation coupon with payload:
    """
    {
      "finalPrice": 15000000,
      "updateReason": "Unauthorized update attempt"
    }
    """
    Then the response status should be 401

  @coupon
  Scenario: Update creates message in conversation with update details
    Given I am authenticated as a "buyer1"
    And I have started a negotiation for announce "seller1_announce_update_coupon_message" with price 16000000
    And I am authenticated as a "seller1"
    And I have created a coupon for current negotiation with price 16000000
    When I update negotiation coupon with payload:
    """
    {
      "finalPrice": 14000000,
      "updateReason": "Price adjustment after review"
    }
    """
    Then the response status should be 200
    And a system message should be created documenting the update

  @coupon
  Scenario: Update preserves update history with versioning
    Given I am authenticated as a "buyer1"
    And I have started a negotiation for announce "seller1_announce_update_coupon_history" with price 19000000
    And I am authenticated as a "seller1"
    And I have created a coupon for current negotiation with price 19000000
    When I update negotiation coupon with payload:
    """
    {
      "finalPrice": 17000000,
      "updateReason": "First update"
    }
    """
    Then the response status should be 200
    When I update negotiation coupon with payload:
    """
    {
      "finalPrice": 15000000,
      "updateReason": "Second update"
    }
    """
    Then the response status should be 200
    And the response should have field "version"
    And the coupon should have update history