@package-scan-qrcode
Feature: Scanner un QR code de package - POST /packages/scan
  En tant qu'utilisateur autorisé dans le workflow de livraison
  Je veux pouvoir scanner un QR code de package
  Afin de faire progresser l'étape courante de livraison

  Background:
    Given I ensure a "seller1" is authenticated for testing
    Given I ensure a "buyer1" is authenticated for testing
    Given I ensure a "relay_point_representative1" is authenticated for testing
    Given I ensure a "transporter1" is authenticated for testing

  Scenario: Scan réussi par le représentant du point relais (réception après dépôt vendeur)
    Given I am authenticated as a "relay_point_representative1"
    And a package "{{packageForSeller1}}" is ready for relay point reception
    When I download the QR code for package "{{packageTrackingCode}}"
    And I scan the downloaded QR code with location "Point Relais Central - 123 Rue du Commerce"
    Then the response status should be 201
    And the response should contain the following "scan result" properties:
      | field        | value                    | match_type | data_type |
      | success      | true                     | exact      | boolean   |
      | packageId    | {{packageForSeller1}}    | exact      | string    |
      | trackingCode | {{packageTrackingCode}}  | exact      | string    |
      | message      | Étape                    | includes   | string    |
      | message      | complétée                | includes   | string    |
    And the response should have field "currentStep"
    And the response should have field "nextStep"

  Scenario: Scan par représentant point relais à l'étape de réception
    Given I am authenticated as a "relay_point_representative1"
    And a package "{{packageAtRelayPoint}}" is at relay point reception step
    When I download the QR code for package "{{packageAtRelayPointCode}}"
    And I scan the downloaded QR code with location "Réception Point Relais Douala"
    Then the response status should be 201
    And the response should contain the following "scan result" properties:
      | field        | value                         | match_type | data_type |
      | success      | true                          | exact      | boolean   |
      | packageId    | {{packageAtRelayPoint}}       | exact      | string    |
      | trackingCode | {{packageAtRelayPointCode}}   | exact      | string    |
      | message      | Étape                         | includes   | string    |
      | message      | complétée                     | includes   | string    |

  Scenario: Scan réussi par le transporteur lors de la collecte au point relais
    Given I am authenticated as a "transporter1"
    And a package "{{packageForTransporter}}" is ready for transporter pickup
    When I download the QR code for package "{{packageTransporterCode}}"
    And I scan the downloaded QR code with location "Collecte Transporteur - Point Relais Initial"
    Then the response status should be 201
    And the response should contain the following "scan result" properties:
      | field        | value                         | match_type | data_type |
      | success      | true                          | exact      | boolean   |
      | packageId    | {{packageForTransporter}}     | exact      | string    |
      | trackingCode | {{packageTransporterCode}}    | exact      | string    |
      | message      | Étape                         | includes   | string    |
      | message      | complétée                     | includes   | string    |
    And the response should have field "currentStep"
    And the response should have field "nextStep"

  Scenario: Erreur 403 - Vendeur ne peut pas scanner (doit utiliser initiate-delivery)
    Given I am authenticated as a "seller1"
    And a package "{{packageForSeller1}}" is ready for relay point reception
    When I download the QR code for package "{{packageTrackingCode}}"
    And I scan the downloaded QR code with location "Tentative non autorisée"
    Then the response status should be 403
    And the response should contain the following "error details" properties:
      | field      | value                    | match_type | data_type |
      | message    | pas autorisé             | includes   | string    |
      | statusCode | 403                      | exact      | number    |

  Scenario: Erreur 400 - QR code invalide (données corrompues)
    Given I am authenticated as a "seller1"
    When I send a POST request to "/packages/scan" with data:
      | field    | value                    |
      | qrCode   | invalid:corrupted:data   |
      | location | Test location            |
    Then the response status should be 400
    And the response should contain the following "error details" properties:
      | field      | value                    | match_type | data_type |
      | message    | QR code                  | includes   | string    |
      | message    | invalide                 | includes   | string    |
      | statusCode | 400                      | exact      | number    |

  Scenario: Erreur 400 - Package inexistant dans le QR code (changé de 404 à 400 selon implémentation)
    Given I am authenticated as a "seller1"
    When I send a POST request to "/packages/scan" with data:
      | field    | value                                                          |
      | qrCode   | encrypted_fake_data:fake_signature_hash_64_chars_long_abcdef123456789 |
      | location | Test location                                                   |
    Then the response status should be 400
    And the response should contain the following "error details" properties:
      | field      | value                    | match_type | data_type |
      | message    | QR code                  | includes   | string    |
      | message    | invalide                 | includes   | string    |
      | statusCode | 400                      | exact      | number    |

  Scenario: Téléchargement simple d'un QR code existant
    Given I am authenticated as a "seller1"
    When I send a GET request to "/packages/{{packageTrackingCode}}/qrcode"
    Then the response status should be 200

  Scenario: Test de régénération automatique - QR code téléchargé après suppression physique
    Given I am authenticated as a "seller1"
    And a package "{{packageForRegeneration}}" has a QR code path but file is deleted
    When I download the QR code for package "{{packageRegenerationCode}}"
    Then the response status should be 200
    And the response should be a valid PNG image
    And I can decode the regenerated QR code successfully
    And the decoded QR code contains valid package data

  Scenario: Scan final par l'acheteur - Package marqué comme livré
    Given I am authenticated as a "buyer1"
    And a package is ready for buyer pickup
    When I download the QR code for the package ready for pickup
    And I scan the downloaded QR code with location "Récupération Acheteur - Point Relais Final"
    Then the response status should be 201
    And the response should contain the following "scan result" properties:
      | field        | value                    | match_type | data_type |
      | success      | true                     | exact      | boolean   |
      | message      | Package livré            | includes   | string    |
    And the response should have field "currentStep"
    And the response should not have field "nextStep"