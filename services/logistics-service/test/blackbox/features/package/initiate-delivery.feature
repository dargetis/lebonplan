@package-initiate-delivery
Feature: Initiation de livraison d'un package par le vendeur
  En tant que vendeur authentifié
  Je veux pouvoir initier la livraison de mon package
  Afin de démarrer le processus de livraison vers l'acheteur

  Background:
    Given I ensure a "seller1" is authenticated for testing
    Given I ensure a "buyer1" is authenticated for testing

  Scenario: Initiation réussie de livraison par le vendeur propriétaire
    Given I am authenticated as a "seller1"
    When I send a POST request to "/packages/{{packageIdForSeller1}}/initiate-delivery" with data:
      | field               | value                 |
      | initialRelayPointId | {{initialRelayPointId}} |
      | weightGrams         | 2000                  |
      | heightCm            | 25                    |
      | widthCm             | 20                    |
    Then the response status should be 201
    And the response should contain the following "initiation result" properties:
      | field        | value                              | match_type | data_type |
      | success      | true                               | exact      | boolean   |
      | packageId    | {{packageIdForSeller1}}            | exact      | string    |
      | deliveryId   | {{expectedDeliveryId}}             | exists     | string    |
      | qrCodeUrl    | {{expectedQrCodeUrl}}              | includes   | string    |
      | trackingCode | {{expectedTrackingCode}}           | starts_with| string    |
      | message      | Livraison initiée                  | includes   | string    |
    And the response should have field "initialStep"

  Scenario: Tentative d'initiation par un utilisateur qui n'est pas le vendeur
    Given I am authenticated as a "buyer1"
    When I send a POST request to "/packages/{{packageIdForSeller1}}/initiate-delivery" with data:
      | field               | value                 |
      | initialRelayPointId | {{initialRelayPointId}} |
      | weightGrams         | 2000                  |
      | heightCm            | 25                    |
      | widthCm             | 20                    |
    Then the response status should be 403
    And the response should contain the following "error details" properties:
      | field      | value                                | match_type | data_type |
      | message    | Only the seller can initiate delivery| includes   | string    |
      | statusCode | 403                                  | exact      | number    |

  Scenario: Tentative d'initiation avec un package inexistant
    Given I am authenticated as a "seller1"
    When I send a POST request to "/packages/{{nonExistentPackageId}}/initiate-delivery" with data:
      | field               | value                 |
      | initialRelayPointId | {{initialRelayPointId}} |
      | weightGrams         | 2000                  |
      | heightCm            | 25                    |
      | widthCm             | 20                    |
    Then the response status should be 404
    And the response should contain the following "error details" properties:
      | field      | value        | match_type | data_type |
      | message    | not found    | includes   | string    |
      | statusCode | 404          | exact      | number    |

  Scenario: Tentative d'initiation avec un point relais inexistant
    Given I am authenticated as a "seller1"
    When I send a POST request to "/packages/{{packageIdForSeller1}}/initiate-delivery" with data:
      | field               | value                      |
      | initialRelayPointId | {{nonExistentRelayPointId}} |
      | weightGrams         | 2000                       |
      | heightCm            | 25                         |
      | widthCm             | 20                         |
    Then the response status should be 404
    And the response should contain the following "error details" properties:
      | field      | value                    | match_type | data_type |
      | message    | Relay point              | includes   | string    |
      | message    | not found                | includes   | string    |
      | statusCode | 404                      | exact      | number    |

  Scenario: Tentative de double initiation de livraison
    Given I am authenticated as a "seller1"
    And the package "{{packageIdAlreadyInitiated}}" has already been initiated
    When I send a POST request to "/packages/{{packageIdAlreadyInitiated}}/initiate-delivery" with data:
      | field               | value                    |
      | initialRelayPointId | {{anotherRelayPointId}} |
      | weightGrams         | 3000                     |
      | heightCm            | 30                       |
      | widthCm             | 25                       |
    Then the response status should be 400
    And the response should contain the following "error details" properties:
      | field      | value                    | match_type | data_type |
      | message    | already initiated        | includes   | string    |
      | statusCode | 400                      | exact      | number    |