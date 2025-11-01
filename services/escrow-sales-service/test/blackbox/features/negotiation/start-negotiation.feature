Feature: Start Negotiation
  As a buyer, I want to start price negotiations with sellers to get better deals on announces

  Background:
    Given I ensure a "seller1" is authenticated for testing

  @negotiation @critical
  Scenario: Start negotiation with seller successfully
    Given I am authenticated as a "buyer1"
    When I start a negotiation with payload:
    """
    {
      "announceId": "seller1_announce_nego_123",
      "proposedPrice": 12000000
    }
    """
    Then the response status should be 201
    And the response should have field "negotiationId"
    And the response should have field "conversationId"
    And the response should have field "announceId"
    And the response should have field "proposedPrice"
    And the response field "proposedPrice" should be 12000000

  @negotiation
  Scenario: Start negotiation with minimum valid price
    Given I am authenticated as a "buyer1"
    When I start a negotiation with payload:
    """
    {
      "announceId": "seller1_announce_nego_min",
      "proposedPrice": 1
    }
    """
    Then the response status should be 201
    And the response should have field "negotiationId"

  @negotiation
  Scenario: Start negotiation with maximum valid price
    Given I am authenticated as a "buyer1"
    When I start a negotiation with payload:
    """
    {
      "announceId": "seller1_announce_nego_max",
      "proposedPrice": 999999999
    }
    """
    Then the response status should be 201
    And the response should have field "negotiationId"

  @negotiation
  Scenario: Cannot start negotiation on own announce (self-negotiation prevention)
    Given I am authenticated as a "buyer1"
    When I start a negotiation with payload:
    """
    {
      "announceId": "buyer1_own_announce_nego",
      "proposedPrice": 10000000
    }
    """
    Then the response status should be 409
    And the response should have field "message"

  @negotiation
  Scenario: Cannot start negotiation on non-existent announce
    Given I am authenticated as a "buyer1"
    When I start a negotiation with payload:
    """
    {
      "announceId": "NOT_FOUND_announce_nego",
      "proposedPrice": 10000000
    }
    """
    Then the response status should be 404
    And the response should have field "message"

  @negotiation
  Scenario: Cannot start negotiation with invalid price - zero
    Given I am authenticated as a "buyer1"
    When I start a negotiation with payload:
    """
    {
      "announceId": "seller1_announce_nego_123",
      "proposedPrice": 0
    }
    """
    Then the response status should be 400
    And the response should have field "message"

  @negotiation
  Scenario: Cannot start negotiation with invalid price - negative
    Given I am authenticated as a "buyer1"
    When I start a negotiation with payload:
    """
    {
      "announceId": "seller1_announce_nego_123",
      "proposedPrice": -1000
    }
    """
    Then the response status should be 400
    And the response should have field "message"

  @negotiation
  Scenario: Cannot start negotiation with invalid price - exceeds maximum
    Given I am authenticated as a "buyer1"
    When I start a negotiation with payload:
    """
    {
      "announceId": "seller1_announce_nego_123",
      "proposedPrice": 100000000000
    }
    """
    Then the response status should be 400
    And the response should have field "message"

  @negotiation
  Scenario: Cannot start negotiation without required announceId
    Given I am authenticated as a "buyer1"
    When I start a negotiation with payload:
    """
    {
      "proposedPrice": 10000000
    }
    """
    Then the response status should be 400
    And the response should have field "message"

  @negotiation
  Scenario: Cannot start negotiation without required proposedPrice
    Given I am authenticated as a "buyer1"
    When I start a negotiation with payload:
    """
    {
      "announceId": "seller1_announce_nego_123"
    }
    """
    Then the response status should be 400
    And the response should have field "message"

  @negotiation
  Scenario: Cannot start negotiation without authentication
    Given I have no authentication
    When I start a negotiation with payload:
    """
    {
      "announceId": "seller1_announce_nego_123",
      "proposedPrice": 10000000
    }
    """
    Then the response status should be 401

  @negotiation
  Scenario: Cannot start duplicate negotiation for same announce
    Given I am authenticated as a "buyer1"
    And I have started a negotiation for announce "seller1_announce_unique" with price 10000000
    When I start a negotiation with payload:
    """
    {
      "announceId": "seller1_announce_unique",
      "proposedPrice": 12000000
    }
    """
    Then the response status should be 409
    And the response should have field "message"