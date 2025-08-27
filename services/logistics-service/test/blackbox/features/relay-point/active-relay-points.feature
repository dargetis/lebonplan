@relay-point-active
Feature: Récupération des points relais actifs
  En tant qu'utilisateur authentifié
  Je veux récupérer la liste des points relais actifs et compatibles
  Afin de sélectionner un point relais pour mon colis

  Background:
    Given I ensure a "seller1" is authenticated for testing
    And I ensure a "buyer1" is authenticated for testing

  @nominal
  Scenario: Récupérer tous les points relais actifs sans filtrage
    Given I am authenticated as a "seller1"
    When I call GET "/relay-points/active"
    Then the response status should be 200
    And the response should be an array
    And the response should contain at least 3 relay points
    And all relay points should have status "active"
    And each "relay point" should have the following fields:
      | id |
      | representantId |
      | name |
      | address |
      | status |
      | capacityWeightGrams |
      | capacityHeightCm |
      | capacityWidthCm |

  @compatibility @nominal
  Scenario: Récupérer les points relais compatibles avec les dimensions d'un petit colis
    Given I am authenticated as a "buyer1"
    When I call GET "/relay-points/active" with query parameters:
      | packageWeightGrams | 1000 |
      | packageHeightCm    | 20   |
      | packageWidthCm     | 15   |
    Then the response status should be 200
    And the response should be an array
    And all returned relay points should be compatible with package dimensions
    And all relay points should have status "active"

  @compatibility @nominal
  Scenario: Récupérer les points relais compatibles avec les dimensions d'un gros colis
    Given I am authenticated as a "buyer1"
    When I call GET "/relay-points/active" with query parameters:
      | packageWeightGrams | 20000 |
      | packageHeightCm    | 50    |
      | packageWidthCm     | 50    |
    Then the response status should be 200
    And the response should be an array
    And all returned relay points should be compatible with package dimensions
    And all relay points should have status "active"
    And the response should contain fewer relay points than without filter