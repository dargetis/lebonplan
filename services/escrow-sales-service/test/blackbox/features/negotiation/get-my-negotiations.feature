Feature: Get My Negotiations
  As a user, I want to view all my negotiations to track my buying and selling activities

  Background:
    Given I ensure a "seller1" is authenticated for testing
    And I ensure a "seller2" is authenticated for testing

  @negotiation @critical @bug
  Scenario: Get my negotiations as buyer with multiple negotiations
    Given I am authenticated as a "buyer1"
    And I have started a negotiation for announce "seller1_announce_my_nego_1" with price 10000000
    And I have started a negotiation for announce "seller2_announce_my_nego_2" with price 15000000
    When I get my negotiations
    Then the response status should be 200
    And the response should be an array with at least 2 items
    And the negotiations should contain my role as "BUYER"
    And each negotiation should have field "negotiationId"
    And each negotiation should have field "announceId"
    And each negotiation should have field "role"

  @negotiation
  Scenario: Get my negotiations as seller with incoming negotiations
    Given I am authenticated as a "buyer1"
    And I have started a negotiation for announce "seller1_announce_my_seller_1" with price 12000000
    And I have started a negotiation for announce "seller1_announce_my_seller_2" with price 18000000
    When I am authenticated as a "seller1"
    And I get my negotiations
    Then the response status should be 200
    And the response should be an array with at least 2 items
    And the negotiations should contain my role as "SELLER"

  @negotiation
  Scenario: Get my negotiations with mixed roles (buyer and seller)
    Given I am authenticated as a "buyer1"
    And I have started a negotiation for announce "seller1_announce_mixed_1" with price 10000000
    When I am authenticated as a "seller1"
    And I have started a negotiation for announce "buyer1_own_announce_mixed" with price 20000000
    And I get my negotiations
    Then the response status should be 200
    And the response should be an array with at least 1 items
    And the negotiations should contain both "BUYER" and "SELLER" roles

  @negotiation
  Scenario: Get my negotiations when no negotiations exist
    Given I am authenticated as a "buyer2"
    When I get my negotiations
    Then the response status should be 200
    And the response should be an array with 0 items

  @negotiation
  Scenario: Get my negotiations includes other participant information
    Given I am authenticated as a "buyer1"
    And I have started a negotiation for announce "seller1_announce_participant_info" with price 14000000
    When I get my negotiations
    Then the response status should be 200
    And the negotiations should have other participant information
    And the negotiations should have announce details

  @negotiation
  Scenario: Cannot get my negotiations without authentication
    Given I have no authentication
    When I get my negotiations
    Then the response status should be 401

  @negotiation
  Scenario: Get my negotiations shows current status
    Given I am authenticated as a "buyer1"
    And I have started a negotiation for announce "seller1_announce_status_check" with price 16000000
    When I get my negotiations
    Then the response status should be 200
    And the negotiations should have status information
    And the negotiations should show creation dates