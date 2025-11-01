Feature: Get Negotiation Coupon
  As a negotiation participant, I want to view coupon details to see if seller has accepted the negotiation

  Background:
    Given I ensure a "seller1" is authenticated for testing
    And I ensure a "buyer1" is authenticated for testing

  @coupon @critical
  Scenario: Get negotiation coupon as buyer when coupon exists
    Given I am authenticated as a "buyer1"
    And I have started a negotiation for announce "seller1_announce_get_coupon_123" with price 14000000
    And I am authenticated as a "seller1"
    And I have created a coupon for current negotiation with price 14000000
    When I am authenticated as a "buyer1"
    And I get negotiation coupon for current negotiation
    Then the response status should be 200
    And the response should have field "couponId"
    And the response should have field "code"
    And the response should have field "finalPrice"
    And the response should have field "status"
    And the response should have field "expiresAt"
    And the response field "finalPrice" should be 14000000
    And the response field "status" should be "ACTIVE"

  @coupon
  Scenario: Get negotiation coupon as seller when coupon exists
    Given I am authenticated as a "buyer1"
    And I have started a negotiation for announce "seller1_announce_get_coupon_seller" with price 16000000
    And I am authenticated as a "seller1"
    And I have created a coupon for current negotiation with price 16000000
    When I get negotiation coupon for current negotiation
    Then the response status should be 200
    And the response should have field "couponId"
    And the response field "finalPrice" should be 16000000

  @coupon
  Scenario: Get negotiation coupon when no coupon exists returns null
    Given I am authenticated as a "buyer1"
    And I have started a negotiation for announce "seller1_announce_get_coupon_none_2" with price 12000000
    When I get negotiation coupon for current negotiation
    Then the response status should be 200
    And the response body should be null

  @coupon
  Scenario: Cannot get negotiation coupon for non-existent negotiation
    Given I am authenticated as a "buyer1"
    When I get negotiation coupon for negotiation "non_existent_negotiation_coupon"
    Then the response status should be 404
    And the response should have field "message"

  @coupon
  Scenario: Cannot get negotiation coupon as unauthorized user
    Given I am authenticated as a "buyer1"
    And I have started a negotiation for announce "seller1_announce_get_coupon_unauth_2" with price 15000000
    And I am authenticated as a "seller1"
    And I have created a coupon for current negotiation with price 15000000
    When I am authenticated as a "buyer2"
    And I get negotiation coupon for current negotiation
    Then the response status should be 403
    And the response should have field "message"

  @coupon
  Scenario: Cannot get negotiation coupon without authentication
    Given I am authenticated as a "buyer1"
    And I have started a negotiation for announce "seller1_announce_get_coupon_no_auth_2" with price 10000000
    And I am authenticated as a "seller1"
    And I have created a coupon for current negotiation with price 10000000
    When I have no authentication
    And I get negotiation coupon for current negotiation
    Then the response status should be 401

  @coupon
  Scenario: Get negotiation coupon shows all coupon details
    Given I am authenticated as a "buyer1"
    And I have started a negotiation for announce "seller1_announce_get_coupon_details" with price 18000000
    And I am authenticated as a "seller1"
    And I have created a coupon for current negotiation with price 16000000
    When I get negotiation coupon for current negotiation
    Then the response status should be 200
    And the response should have field "version"
    And the response should have field "createdAt"
    And the response should have field "updatedAt"
    And the coupon code should match pattern "NEGO-"