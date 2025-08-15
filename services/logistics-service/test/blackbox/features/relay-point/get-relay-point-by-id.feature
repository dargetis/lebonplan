@relay-point-by-id
Feature: GET /relay-points/:id - Récupérer un point relais par ID

  Background:
    Given I ensure a "seller1" is authenticated for testing

  Scenario: Récupération réussie d'un point relais avec tous les champs
    Given I am authenticated as a "seller1"
    When I send a GET request to "/relay-points/{relayPointFullId}"
    Then the response status should be 200
    And the response should contain all relay point fields
    And the response should have relay point with id "{relayPointFullId}"
    And the response should have name "Point Relais Complet"
    And the response should have status "active"
    And the response should have all optional fields populated

  Scenario: Récupération réussie d'un point relais avec champs minimaux
    Given I am authenticated as a "seller1"
    When I send a GET request to "/relay-points/{relayPointMinimalId}"
    Then the response status should be 200
    And the response should contain all relay point fields
    And the response should have relay point with id "{relayPointMinimalId}"
    And the response should have name "Point Relais Minimal"
    And the response should have status "active"
    And the response should have minimal optional fields

  Scenario: Erreur 400 pour un ID invalide (non-UUID)
    Given I am authenticated as a "seller1"
    When I send a GET request to "/relay-points/invalid-uuid-format"
    Then the response status should be 400
    And the response should contain an error message about invalid UUID format

  Scenario: Erreur 404 pour un point relais inexistant (UUID valide)
    Given I am authenticated as a "seller1"
    When I send a GET request to "/relay-points/00000000-0000-4000-8000-000000000000"
    Then the response status should be 404
    And the response should contain an error message about point relais not found