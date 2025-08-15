@package-create
Feature: Créer un package manuellement - POST /packages
  En tant qu'utilisateur authentifié
  Je veux pouvoir créer un package manuellement
  Afin de déclencher automatiquement le workflow de livraison complet (simulation payment.completed)

  Background:
    Given I ensure a "buyer1" is authenticated for testing

  Scenario: Créer un package avec point relais final spécifié
    Given I am authenticated as a "buyer1"
    When I send a POST request to "/packages" with data:
      | field               | value                                  |
      | orderId             | order-test-001                         |
      | sellerId            | seller1                                |
      | buyerId             | buyer1                                 |
      | finalRelayPointId   | {{finalRelayPointId}}                  |
      | weightGrams         | 2500                                   |
      | heightCm            | 15                                     |
      | widthCm             | 25                                     |
      | description         | Téléphone Samsung Galaxy avec accessoires |
    Then the response status should be 201
    And the response should contain the following "package data" properties:
      | field               | value                                  | match_type | data_type |
      | orderId             | order-test-001                         | exact      | string    |
      | sellerId            | seller1                                | exact      | string    |
      | buyerId             | buyer1                                 | exact      | string    |
      | finalRelayPointId   | {{finalRelayPointId}}                  | exact      | uuid      |
      | weightGrams         | 2500                                   | exact      | number    |
      | heightCm            | 15                                     | exact      | number    |
      | widthCm             | 25                                     | exact      | number    |
      | description         | Téléphone Samsung Galaxy avec accessoires | exact      | string    |
      | status              | CREATED                                | exact      | string    |
    And the response should contain the following "created package" properties:
      | field     | value | match_type | data_type |
      | id        |       | exists     | uuid      |
      | code      |       | exists     | string    |
      | qrCodePath |      | exists     | string    |
      | createdAt |       | exists     | string    |
      | updatedAt |       | exists     | string    |
    And the tracking code should have format "LBP-YYYYMMDD-XXXXXX"
    And the delivery should be created automatically
    And the delivery steps should be generated automatically

  Scenario: Créer un package sans point relais final (optionnel)
    Given I am authenticated as a "buyer1"
    When I send a POST request to "/packages" with data:
      | field               | value                                  |
      | orderId             | order-test-002                         |
      | sellerId            | seller1                                |
      | buyerId             | buyer1                                 |
      | weightGrams         | 1500                                   |
      | heightCm            | 10                                     |
      | widthCm             | 20                                     |
      | description         | Livre collection rare                  |
    Then the response status should be 201
    And the response should contain the following "package data" properties:
      | field               | value                    | match_type | data_type |
      | orderId             | order-test-002           | exact      | string    |
      | finalRelayPointId   |                          | is_null    | null      |
      | weightGrams         | 1500                     | exact      | number    |
      | status              | CREATED                  | exact      | string    |
    And the delivery should be created automatically

  Scenario: Échec - Données invalides (poids négatif)
    Given I am authenticated as a "buyer1"
    When I send a POST request to "/packages" with data:
      | field               | value                                  |
      | orderId             | order-test-003                         |
      | sellerId            | seller1                                |
      | buyerId             | buyer1                                 |
      | weightGrams         | -100                                   |
      | heightCm            | 15                                     |
      | widthCm             | 25                                     |
    Then the response status should be 400
    And the response should contain the following "error details" properties:
      | field   | value                           | match_type        | data_type |
      | message | Le poids doit être positif      | includes_in_array | array     |

  Scenario: Échec - Champs obligatoires manquants
    Given I am authenticated as a "buyer1"
    When I send a POST request to "/packages" with data:
      | field               | value                                  |
      | orderId             | order-test-004                         |
      | sellerId            | seller1                                |
      | weightGrams         | 2000                                   |
      | heightCm            | 15                                     |
      | widthCm             | 25                                     |
    Then the response status should be 400
    And the response should contain the following "error details" properties:
      | field   | value                           | match_type        | data_type |
      | message | buyerId                         | includes_in_array | array     |