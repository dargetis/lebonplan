@relay-point-by-representant
Feature: Get Relay Points by Representant
  As a user of the logistics service
  I want to get all relay points managed by a specific representant
  So that I can see which relay points a representant manages

  Background:
    Given I am authenticated as a "buyer1"

  Scenario: Successfully get relay points for representant with multiple points
    When I request relay points for representant "repr-multiple-id"
    Then the response status should be 200
    And the response should contain 3 relay points
    And each "relay point" should have the following fields:
      | id |
      | representantId |
      | name |
      | address |
      | status |
      | capacityWeightGrams |
      | capacityHeightCm |
      | capacityWidthCm |
    And all relay points should have representantId "repr-multiple-id"

  Scenario: Successfully get relay points for representant with one point
    When I request relay points for representant "repr-single-id"
    Then the response status should be 200
    And the response should contain 1 relay points
    And each "relay point" should have the following fields:
      | id |
      | representantId |
      | name |
      | address |
      | status |
      | capacityWeightGrams |
      | capacityHeightCm |
      | capacityWidthCm |
    And all relay points should have representantId "repr-single-id"

  Scenario: Successfully get empty list for representant with no relay points
    When I request relay points for representant "repr-empty-id"
    Then the response status should be 200
    And the response should contain 0 relay points
    And the response should be an empty array

  Scenario: Successfully get empty list for non-existent representant
    When I request relay points for representant "non-existent-repr-id"
    Then the response status should be 200
    And the response should contain 0 relay points
    And the response should be an empty array