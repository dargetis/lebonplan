Feature: Get Negotiation Status for Announce
  As a user, I want to check if I have an active negotiation for a specific announce to prevent duplicates

  Background:
    Given I ensure a "seller1" is authenticated for testing

  @negotiation @critical
  Scenario: Check negotiation status when active negotiation exists
    Given I am authenticated as a "buyer1"
    And I have started a negotiation for announce "seller1_announce_status_active" with price 12000000
    When I check negotiation status for announce "seller1_announce_status_active"
    Then the response status should be 200
    And the response should have field "hasActiveNegotiation"
    And the response field "hasActiveNegotiation" should be true
    And the response should have field "negotiationId"
    And the response should have field "status"

  @negotiation
  Scenario: Check negotiation status when no negotiation exists
    Given I am authenticated as a "buyer1"
    When I check negotiation status for announce "seller1_announce_status_none"
    Then the response status should be 200
    And the response should have field "hasActiveNegotiation"
    And the response field "hasActiveNegotiation" should be false

  @negotiation
  Scenario: Check negotiation status for non-existent announce
    Given I am authenticated as a "buyer1"
    When I check negotiation status for announce "NOT_FOUND_announce_status"
    Then the response status should be 200
    And the response should have field "hasActiveNegotiation"
    And the response field "hasActiveNegotiation" should be false

  @negotiation
  Scenario: Check negotiation status for own announce
    Given I am authenticated as a "buyer1"
    When I check negotiation status for announce "buyer1_own_announce_status"
    Then the response status should be 200
    And the response should have field "hasActiveNegotiation"
    And the response field "hasActiveNegotiation" should be false

  @negotiation
  Scenario: Cannot check negotiation status without authentication
    Given I have no authentication
    When I check negotiation status for announce "seller1_announce_status_unauth"
    Then the response status should be 401

  @negotiation
  Scenario: Check negotiation status shows correct information
    Given I am authenticated as a "buyer1"
    And I have started a negotiation for announce "seller1_announce_status_info" with price 15000000
    When I check negotiation status for announce "seller1_announce_status_info"
    Then the response status should be 200
    And the response field "hasActiveNegotiation" should be true
    And the response should have field "proposedPrice"
    And the response field "proposedPrice" should be 15000000