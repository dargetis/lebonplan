Feature: Get Negotiation Details
  As a negotiation participant, I want to view negotiation details to track the negotiation progress

  Background:
    Given I ensure a "seller1" is authenticated for testing

  @negotiation @critical
  Scenario: Get negotiation details as buyer
    Given I am authenticated as a "buyer1"
    And I have started a negotiation for announce "seller1_announce_get_123" with price 15000000
    When I get negotiation details for current negotiation
    Then the response status should be 200
    And the response should have field "negotiationId"
    And the response should have field "conversationId"
    And the response should have field "announceId"
    And the response should have field "proposedPrice"
    And the response should have field "status"
    And the response should have field "announceTitle"
    And the response should have field "announceOriginalPrice"
    And the response should have field "announceOriginalPriceInFCFA"

  @negotiation
  Scenario: Get negotiation details as seller
    Given I am authenticated as a "buyer1"
    And I have started a negotiation for announce "seller1_announce_get_456" with price 18000000
    When I am authenticated as a "seller1"
    And I get negotiation details for current negotiation
    Then the response status should be 200
    And the response should have field "negotiationId"
    And the response should have field "announceTitle"

  @negotiation
  Scenario: Cannot get negotiation details for non-existent negotiation
    Given I am authenticated as a "buyer1"
    When I get negotiation details for negotiation "non_existent_negotiation_id"
    Then the response status should be 404
    And the response should have field "message"

  @negotiation
  Scenario: Cannot get negotiation details as unauthorized user
    Given I am authenticated as a "buyer1"
    And I have started a negotiation for announce "seller1_announce_get_789" with price 20000000
    When I am authenticated as a "buyer2"
    And I get negotiation details for current negotiation
    Then the response status should be 403
    And the response should have field "message"

  @negotiation
  Scenario: Cannot get negotiation details without authentication
    Given I am authenticated as a "buyer1"
    And I have started a negotiation for announce "seller1_announce_get_unauth" with price 15000000
    When I have no authentication
    And I get negotiation details for current negotiation
    Then the response status should be 401

  @negotiation
  Scenario: Negotiation details include enriched announce information
    Given I am authenticated as a "buyer1"
    And I have started a negotiation for announce "seller1_announce_enriched" with price 25000000
    When I get negotiation details for current negotiation
    Then the response status should be 200
    And the response should have field "announceTitle"
    And the response should have field "announceOriginalPrice"
    And the response should have field "announceOriginalPriceInFCFA"