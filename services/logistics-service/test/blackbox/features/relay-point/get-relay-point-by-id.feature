@relay-point-by-id
Feature: GET /relay-points/:id - Récupérer un point relais par ID

  Background:
    Given I ensure a "seller1" is authenticated for testing

  Scenario: Récupération réussie d'un point relais avec tous les champs
    Given I am authenticated as a "seller1"
    When I send a GET request to "/relay-points/{{relayPointFullId}}"
    Then the response status should be 200
    And the response should contain the following "relay point data" properties:
      | field                | value                     | match_type | data_type |
      | id                   | {{relayPointFullId}}      | exact      | uuid      |
      | name                 | Point Relais Complet     | exact      | string    |
      | status               | active                    | exact      | string    |
      | representantId       |                           | exact      | string    |
      | address              |                           | exact      | string    |
      | capacityWeightGrams  | 15000                     | exact      | number    |
      | capacityHeightCm     | 50                        | exact      | number    |
      | capacityWidthCm      | 40                        | exact      | number    |
      | latitude             | 48.85660000               | exact      | string    |
      | longitude            | 2.35220000                | exact      | string    |
      | contactPerson        | Jean Dupont               | exact      | string    |
      | contactPhone         | +33123456789              | exact      | string    |
      | contactEmail         | jean.dupont@example.com   | exact      | string    |
      | openingHours         | Lun-Ven: 9h-18h, Sam: 9h-12h | exact   | string    |
      | specialInstructions  | Entrée par l'arrière du bâtiment | exact | string  |

  Scenario: Récupération réussie d'un point relais avec champs minimaux
    Given I am authenticated as a "seller1"
    When I send a GET request to "/relay-points/{{relayPointMinimalId}}"
    Then the response status should be 200
    And the response should contain the following "minimal relay point data" properties:
      | field                | value                     | match_type | data_type |
      | id                   | {{relayPointMinimalId}}   | exact      | uuid      |
      | name                 | Point Relais Minimal     | exact      | string    |
      | status               | active                    | exact      | string    |
      | representantId       |                           | exact      | string    |
      | address              |                           | exact      | string    |
      | capacityWeightGrams  | 8000                      | exact      | number    |
      | capacityHeightCm     | 30                        | exact      | number    |
      | capacityWidthCm      | 25                        | exact      | number    |

  Scenario: Erreur 400 pour un ID invalide (non-UUID)
    Given I am authenticated as a "seller1"
    When I send a GET request to "/relay-points/invalid-uuid-format"
    Then the response status should be 400
    And the response should contain the following "validation error" properties:
      | field   | value    | match_type | data_type |
      | message | invalide | includes   | string    |
      | message | UUID     | includes   | string    |

  Scenario: Erreur 404 pour un point relais inexistant (UUID valide)
    Given I am authenticated as a "seller1"
    When I send a GET request to "/relay-points/00000000-0000-4000-8000-000000000000"
    Then the response status should be 404
    And the response should contain the following "not found error" properties:
      | field   | value      | match_type | data_type |
      | message | non trouvé | includes   | string    |