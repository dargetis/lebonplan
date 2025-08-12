Feature: Recherche et Sélection Manuelle de Points Relais avec Géolocalisation
  En tant qu'utilisateur
  Je veux rechercher et choisir manuellement un point relais AVANT de finaliser ma commande
  Afin que mon package soit assigné au point relais que j'ai sélectionné

  Background:
    Given I am authenticated as a "seller1"
    And there are active relay points in the database

  @relay-point @search
  Scenario: Recherche de points relais par coordonnées GPS
    When I search for relay points with coordinates:
      | latitude | longitude | radiusKm |
      | 48.8566  | 2.3522    | 5        |
    Then I should receive a list of nearby relay points
    And the response should contain relay points within the specified radius
    And each relay point should have all required information:
      | field                 |
      | id                   |
      | name                 |
      | address              |
      | latitude             |
      | longitude            |
      | capacityWeightGrams  |
      | capacityHeightCm     |
      | capacityWidthCm      |
      | status               |

  @relay-point @search
  Scenario: Recherche de points relais par adresse
    When I search for relay points with address "123 Rue de la République, Paris"
    Then I should receive a list of matching relay points
    And each relay point should contain the search term in its address

  @relay-point @search
  Scenario: Recherche de points relais par ville
    When I search for relay points with city "Paris"
    Then I should receive a list of matching relay points
    And each relay point should be located in or near Paris

  @relay-point @search
  Scenario: Gestion des recherches sans résultats
    When I search for relay points with coordinates:
      | latitude | longitude | radiusKm |
      | 40.7128  | -74.0060  | 1        |
    Then I should receive an empty list of relay points
    And the total count should be 0

  @relay-point @search-validation
  Scenario: Validation des paramètres de recherche manquants
    When I search for relay points without any parameters
    Then I should receive a 400 error
    And the error message should indicate that at least one search criteria is required

  @relay-point @search-validation
  Scenario: Validation des coordonnées incomplètes
    When I search for relay points with incomplete coordinates:
      | latitude |
      | 48.8566  |
    Then I should receive a 400 error
    And the error message should indicate that latitude and longitude must be provided together

  @relay-point @compatibility
  Scenario: Vérification de compatibilité automatique lors de la recherche par coordonnées
    When I search for relay points with coordinates and package dimensions:
      | latitude | longitude | radiusKm | packageWeight | packageHeight | packageWidth |
      | 48.8566  | 2.3522    | 10       | 25000         | 60            | 60           |
    Then I should receive a list of nearby relay points
    And all returned relay points should be compatible with the package dimensions
    And relay points with insufficient capacity should be excluded

  @relay-point @compatibility
  Scenario: Vérification de compatibilité automatique lors de la recherche par adresse
    When I search for relay points by address with package dimensions:
      | address                | packageWeight | packageHeight | packageWidth |
      | Rue de la République   | 25000         | 60            | 60           |
    Then I should receive a list of matching relay points
    And all returned relay points should be compatible with the package dimensions

  @relay-point @compatibility  
  Scenario: Vérification de compatibilité automatique lors de la recherche par ville
    When I search for relay points by city with package dimensions:
      | city    | packageWeight | packageHeight | packageWidth |
      | Paris   | 25000         | 60            | 60           |
    Then I should receive a list of matching relay points
    And all returned relay points should be compatible with the package dimensions

  @relay-point @end-to-end
  Scenario: Workflow complet de sélection de point relais et création de package
    # Étape 1: Recherche et sélection du point relais
    When I search for relay points with coordinates:
      | latitude | longitude | radiusKm |
      | 48.8566  | 2.3522    | 10       |
    Then I should receive a list of nearby relay points
    And I select the first relay point from the results

    # Étape 2: Finalisation de commande avec point relais sélectionné
    When an order finalized event is published with:
      | orderId          | sellerId   | buyerId   | relayPointId     |
      | order-relay-test | seller-123 | buyer-456 | <selected-relay> |
    And the event contains package item with dimensions:
      | weightGrams | heightCm | widthCm | description       |
      | 1500        | 10       | 20      | Test package item |

    # Étape 3: Vérification de la création automatique du package
    Then a package should be automatically created from the order finalized event
    And the created package should have the pre-selected relay point assigned
    And the package should have status "CREATED"
    And the package should have a valid tracking code
    And the package should have a QR code generated

    # Étape 4: Validation des données du package créé
    When I retrieve the created package by its tracking code
    Then the package details should match:
      | field        | value            |
      | orderId      | order-relay-test |
      | sellerId     | seller-123       |
      | buyerId      | buyer-456        |
      | relayPointId | <selected-relay> |
      | status       | CREATED          |
      | weightGrams  | 1500             |
      | heightCm     | 10               |
      | widthCm      | 20               |
    And the tracking history should show initial creation event

  @relay-point @multiple-scenarios
  Scenario Outline: Recherche avec différents critères géographiques
    When I search for relay points using <search_type>:
      | parameter | value   |
      | <param>   | <value> |
    Then I should receive a list of relay points
    And the results should be relevant to the search criteria

    Examples:
      | search_type | param   | value                |
      | address     | address | Rue de Rivoli, Paris |
      | city        | city    | Lyon                 |

  @relay-point @integration
  Scenario: Intégration avec le système de tracking
    Given I have created a package with an assigned relay point
    When I update the package status to "DEPOSITED"
    Then the tracking system should record the event
    And the tracking should include the relay point information
    And the package location should reference the relay point address