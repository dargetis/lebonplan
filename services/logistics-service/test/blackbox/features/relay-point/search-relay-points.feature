@relay-point-search
Feature: Recherche de points relais avec filtrage
  En tant qu'utilisateur authentifié
  Je veux rechercher des points relais selon différents critères
  Afin de trouver le point relais le plus adapté à mes besoins

  Background:
    Given I ensure a "seller1" is authenticated for testing
    And I ensure a "buyer1" is authenticated for testing

  @nominal
  Scenario: Recherche de points relais par ville
    Given I am authenticated as a "seller1"
    When I call GET "/relay-points/search" with query parameters:
      | city | Paris |
    Then the response status should be 200
    And the response should have field "relayPoints"
    And the response should have field "total"
    And the response should have field "searchParams"
    And the response field "searchParams" should contain the search criteria
    And all returned relay points should be in Paris
    And all relay points should have status "active"

  @nominal
  Scenario: Recherche de points relais par adresse
    Given I am authenticated as a "buyer1"
    When I call GET "/relay-points/search" with query parameters:
      | address | République |
    Then the response status should be 200
    And the response should have field "relayPoints"
    And all returned relay points should match the address search
    And all relay points should have status "active"

  @geolocation @nominal
  Scenario: Recherche géolocalisée de points relais avec rayon
    Given I am authenticated as a "buyer1"
    When I call GET "/relay-points/search" with query parameters:
      | latitude  | 48.8566 |
      | longitude | 2.3522  |
      | radiusKm  | 5       |
    Then the response status should be 200
    And the response should have field "relayPoints"
    And all returned relay points should be within the geographic radius
    And all relay points should have status "active"

  @compatibility @nominal
  Scenario: Recherche avec filtrage de compatibilité package
    Given I am authenticated as a "seller1"
    When I call GET "/relay-points/search" with query parameters:
      | city                | Paris |
      | packageWeightGrams  | 2000  |
      | packageHeightCm     | 25    |
      | packageWidthCm      | 20    |
    Then the response status should be 200
    And all returned relay points should be compatible with package dimensions
    And all relay points should have status "active"

  @error
  Scenario: Erreur - Aucun critère de recherche fourni
    Given I am authenticated as a "seller1"
    When I call GET "/relay-points/search" without parameters
    Then the response status should be 400
    And the response should contain error message "Au moins un critère de recherche est requis"

  @error
  Scenario: Erreur - Coordonnées incomplètes
    Given I am authenticated as a "buyer1"
    When I call GET "/relay-points/search" with query parameters:
      | latitude | 48.8566 |
    Then the response status should be 400
    And the response should contain error message "Latitude et longitude doivent être fournies ensemble"