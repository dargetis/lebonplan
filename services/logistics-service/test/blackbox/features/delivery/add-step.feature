@delivery-add-step
Feature: Ajout d'étape intermédiaire dans une delivery
  En tant qu'utilisateur autorisé (transporteur, représentant point relais, admin)
  Je veux pouvoir ajouter des étapes intermédiaires dans le workflow de livraison
  Afin d'optimiser la route et assurer la flexibilité logistique

  Background:
    Given I ensure a "transporter1" is authenticated for testing
    Given I ensure a "relay_point_representative1" is authenticated for testing
    Given I ensure a "admin" is authenticated for testing
    Given I ensure a "seller1" is authenticated for testing
    Given I ensure a "buyer1" is authenticated for testing

  Scenario: Ajout réussi d'étape par un transporteur autorisé
    Given I am authenticated as a "transporter1"
    When I send a POST request to "/deliveries/{{deliveryIdWithSteps}}/steps" with data:
      | field              | value                              |
      | type               | INTERMEDIATE                       |
      | relayPointId       | {{availableRelayPointId}}          |
      | recipientType      | RELAY_POINT                        |
      | recipientId        | {{availableRelayPointId}}          |
      | description        | Étape intermédiaire via République |
      | insertAfterStepId  | {{firstStepId}}                    |
    Then the response status should be 201
    And the response should contain the following "step creation result" properties:
      | field       | value                  | match_type | data_type |
      | id          | {{newStepId}}          | exists     | string    |
      | deliveryId  | {{deliveryIdWithSteps}}| exact      | string    |
      | handlerType | TRANSPORTER            | exact      | string    |
      | handlerId   | {{testTransporterId1}} | exact      | string    |
      | recipientType| RELAY_POINT           | exact      | string    |
      | recipientId | {{availableRelayPointId}}| exact    | string    |
      | status      | pending                | exact      | string    |
      | isMandatory | false                  | exact      | boolean   |
      | description | Étape intermédiaire    | includes   | string    |

  Scenario: Ajout réussi d'étape par représentant point relais
    Given I am authenticated as a "relay_point_representative1"
    When I send a POST request to "/deliveries/{{deliveryIdWithSteps}}/steps" with data:
      | field              | value                          |
      | type               | INTERMEDIATE                   |
      | relayPointId       | {{representantOwnedRelayPoint}}|
      | recipientType      | TRANSPORTER                    |
      | recipientId        | {{testTransporterId1}}         |
      | description        | Transit via mon point relais  |
    Then the response status should be 201
    And the response should contain the following "step creation result" properties:
      | field       | value                          | match_type | data_type |
      | handlerType | RELAY_POINT                    | exact      | string    |
      | handlerId   | {{representantOwnedRelayPoint}}| exact      | string    |
      | recipientType| TRANSPORTER                   | exact      | string    |
      | recipientId | {{testTransporterId1}}         | exact      | string    |

  Scenario: Ajout réussi d'étape par admin (bypass business capabilities)
    Given I am authenticated as a "admin"
    When I send a POST request to "/deliveries/{{deliveryIdWithSteps}}/steps" with data:
      | field              | value                          |
      | type               | INTERMEDIATE                   |
      | handlerType        | TRANSPORTER                    |
      | handlerId          | {{testTransporterId1}}         |
      | relayPointId       | {{availableRelayPointId}}      |
      | recipientType      | RELAY_POINT                    |
      | recipientId        | {{availableRelayPointId}}      |
      | description        | Étape admin pour optimisation  |
    Then the response status should be 201
    And the response should contain the following "step creation result" properties:
      | field       | value                          | match_type | data_type |
      | handlerType | TRANSPORTER                    | exact      | string    |
      | handlerId   | {{testTransporterId1}}         | exact      | string    |
      | recipientType| RELAY_POINT                   | exact      | string    |
      | recipientId | {{availableRelayPointId}}      | exact      | string    |
      | status      | pending                        | exact      | string    |
      | isMandatory | false                          | exact      | boolean   |
      | description | admin pour optimisation        | includes   | string    |

  Scenario: Ajout réussi d'étape avec localisation custom
    Given I am authenticated as a "transporter1"
    When I send a POST request to "/deliveries/{{deliveryIdWithSteps}}/steps" with data:
      | field           | value                    |
      | type            | INTERMEDIATE             |
      | customLocation  | Entrepôt Douala Centre   |
      | recipientType   | BUYER                    |
      | recipientId     | {{buyerUserId}}          |
      | description     | Transit entrepôt central |
    Then the response status should be 201
    And the response should contain the following "step creation result" properties:
      | field          | value                | match_type | data_type |
      | customLocation | Entrepôt Douala      | includes   | string    |
      | relayPointId   |                      | is_null    | null      |

  Scenario: Refus d'ajout par utilisateur non autorisé
    Given I am authenticated as a "seller1"
    When I send a POST request to "/deliveries/{{deliveryIdWithSteps}}/steps" with data:
      | field         | value                     |
      | type          | INTERMEDIATE              |
      | relayPointId  | {{availableRelayPointId}} |
      | recipientType | RELAY_POINT               |
      | recipientId   | {{availableRelayPointId}} |
      | description   | Tentative non autorisée  |
    Then the response status should be 403
    And the response should contain the following "error details" properties:
      | field      | value                     | match_type | data_type |
      | message    | transporteurs et représentants | includes_in_array | array |
      | statusCode | 403                       | exact      | number    |

  Scenario: Refus d'ajout avec delivery inexistante
    Given I am authenticated as a "transporter1"
    When I send a POST request to "/deliveries/{{nonExistentDeliveryId}}/steps" with data:
      | field         | value                           |
      | type          | INTERMEDIATE                    |
      | relayPointId  | {{availableRelayPointId}}       |
      | recipientType | RELAY_POINT                     |
      | recipientId   | {{availableRelayPointId}}       |
      | description   | Étape sur delivery inexistante |
    Then the response status should be 404
    And the response should contain the following "error details" properties:
      | field      | value        | match_type | data_type |
      | message    | not found    | includes_in_array | array |
      | statusCode | 404          | exact      | number    |

  Scenario: Refus d'ajout sans relayPointId ni customLocation
    Given I am authenticated as a "transporter1"
    When I send a POST request to "/deliveries/{{deliveryIdWithSteps}}/steps" with data:
      | field         | value                     |
      | type          | INTERMEDIATE              |
      | recipientType | RELAY_POINT               |
      | recipientId   | {{availableRelayPointId}} |
      | description   | Étape sans localisation   |
    Then the response status should be 400
    And the response should contain the following "error details" properties:
      | field      | value                             | match_type | data_type |
      | message    | relayPointId soit une customLocation | includes_in_array | array |
      | statusCode | 400                               | exact      | number    |

  Scenario: Refus d'ajout avec type non-INTERMEDIATE
    Given I am authenticated as a "transporter1"
    When I send a POST request to "/deliveries/{{deliveryIdWithSteps}}/steps" with data:
      | field         | value                     |
      | type          | FINAL                     |
      | relayPointId  | {{availableRelayPointId}} |
      | recipientType | RELAY_POINT               |
      | recipientId   | {{availableRelayPointId}} |
      | description   | Tentative type final      |
    Then the response status should be 400
    And the response should contain the following "error details" properties:
      | field      | value                        | match_type        | data_type |
      | message    | must be one of the following | includes_in_array | array     |
      | statusCode | 400                          | exact             | number    |

  # === NOUVEAUX SCÉNARIOS : Logique handler/recipient et règles métier ===

  Scenario: Auto-assignment handler pour transporteur (handler omis)
    Given I am authenticated as a "transporter1"
    When I send a POST request to "/deliveries/{{deliveryIdWithSteps}}/steps" with data:
      | field         | value                         |
      | type          | INTERMEDIATE                  |
      | relayPointId  | {{availableRelayPointId}}     |
      | recipientType | RELAY_POINT                   |
      | recipientId   | {{availableRelayPointId}}     |
      | description   | Transport auto-assigné        |
    Then the response status should be 201
    And the response should contain the following "step creation result" properties:
      | field       | value                            | match_type | data_type |
      | handlerType | TRANSPORTER                      | exact      | string    |
      | handlerId   | {{resolvedTransporterId}}        | exists     | string    |
      | recipientType| RELAY_POINT                     | exact      | string    |
      | recipientId | {{availableRelayPointId}}        | exact      | string    |

  Scenario: Admin doit fournir handler+recipient explicitement
    Given I am authenticated as a "admin"
    When I send a POST request to "/deliveries/{{deliveryIdWithSteps}}/steps" with data:
      | field         | value                         |
      | type          | INTERMEDIATE                  |
      | handlerType   | TRANSPORTER                   |
      | handlerId     | {{testTransporterId1}}        |
      | relayPointId  | {{availableRelayPointId}}     |
      | recipientType | RELAY_POINT                   |
      | recipientId   | {{availableRelayPointId}}     |
      | description   | Étape admin explicite         |
    Then the response status should be 201
    And the response should contain the following "step creation result" properties:
      | field       | value                            | match_type | data_type |
      | handlerType | TRANSPORTER                      | exact      | string    |
      | handlerId   | {{testTransporterId1}}           | exact      | string    |
      | recipientType| RELAY_POINT                     | exact      | string    |
      | recipientId | {{availableRelayPointId}}        | exact      | string    |

  Scenario: Refus admin sans handler explicite
    Given I am authenticated as a "admin"
    When I send a POST request to "/deliveries/{{deliveryIdWithSteps}}/steps" with data:
      | field         | value                         |
      | type          | INTERMEDIATE                  |
      | relayPointId  | {{availableRelayPointId}}     |
      | recipientType | RELAY_POINT                   |
      | recipientId   | {{availableRelayPointId}}     |
      | description   | Admin sans handler explicite  |
    Then the response status should be 400
    And the response should contain the following "error details" properties:
      | field      | value                            | match_type | data_type |
      | message    | doit spécifier handlerType       | includes_in_array | array |
      | statusCode | 400                              | exact      | number    |

  Scenario: Refus RELAY_POINT vers RELAY_POINT (transport impossible)
    Given I am authenticated as a "relay_point_representative1"
    When I send a POST request to "/deliveries/{{deliveryIdWithSteps}}/steps" with data:
      | field         | value                         |
      | type          | INTERMEDIATE                  |
      | handlerType   | RELAY_POINT                   |
      | handlerId     | {{representantOwnedRelayPoint}}|
      | relayPointId  | {{availableRelayPointId}}     |
      | recipientType | RELAY_POINT                   |
      | recipientId   | {{availableRelayPointId}}     |
      | description   | Transport relay vers relay    |
    Then the response status should be 400
    And the response should contain the following "error details" properties:
      | field      | value                            | match_type | data_type |
      | message    | point relais ne peut pas transporter | includes_in_array | array |
      | statusCode | 400                              | exact      | number    |

  Scenario: Refus recipient obligatoire manquant
    Given I am authenticated as a "transporter1"
    When I send a POST request to "/deliveries/{{deliveryIdWithSteps}}/steps" with data:
      | field         | value                         |
      | type          | INTERMEDIATE                  |
      | relayPointId  | {{availableRelayPointId}}     |
      | description   | Étape sans recipient          |
    Then the response status should be 400
    And the response should contain the following "error details" properties:
      | field      | value                            | match_type | data_type |
      | message    | must be one of the following | includes_in_array | array |
      | statusCode | 400                              | exact      | number    |

  Scenario: Insertion autorisée après étape completed (avec étape pending après)
    Given I am authenticated as a "transporter1"
    When I send a POST request to "/deliveries/{{deliveryIdWithSteps}}/steps" with data:
      | field              | value                         |
      | type               | INTERMEDIATE                  |
      | relayPointId       | {{availableRelayPointId}}     |
      | recipientType      | RELAY_POINT                   |
      | recipientId        | {{availableRelayPointId}}     |
      | insertAfterStepId  | {{firstStepId}}               |
      | description        | Insertion après completed OK  |
    Then the response status should be 201
    And the response should contain the following "step creation result" properties:
      | field       | value                            | match_type | data_type |
      | id          | {{newStepId}}                    | exists     | string    |
      | handlerType | TRANSPORTER                      | exact      | string    |
      | status      | pending                          | exact      | string    |
      | description | Insertion après completed        | includes   | string    |

  Scenario: Refus insertion dans zone figée avec états finaux consécutifs
    Given I am authenticated as a "transporter1"
    When I send a POST request to "/deliveries/{{deliveryIdWithCompletedSteps}}/steps" with data:
      | field              | value                         |
      | type               | INTERMEDIATE                  |
      | relayPointId       | {{availableRelayPointId}}     |
      | recipientType      | RELAY_POINT                   |
      | recipientId        | {{availableRelayPointId}}     |
      | insertAfterStepId  | {{completedStepId}}           |
      | description        | Insertion dans zone figée     |
    Then the response status should be 400
    And the response should contain the following "error details" properties:
      | field      | value                                              | match_type | data_type |
      | message    | Impossible d'insérer avant une étape terminée      | includes_in_array | array |
      | statusCode | 400                                                | exact      | number    |

  Scenario: Refus insertion si livraison terminée (buyer COMPLETED)
    Given I am authenticated as a "transporter1"
    When I send a POST request to "/deliveries/{{deliveryIdWithBuyerCompleted}}/steps" with data:
      | field              | value                               |
      | type               | INTERMEDIATE                        |
      | relayPointId       | {{availableRelayPointId}}           |
      | recipientType      | RELAY_POINT                         |
      | recipientId        | {{availableRelayPointId}}           |
      | description        | Insertion sur livraison terminée    |
    Then the response status should be 400
    And the response should contain the following "error details" properties:
      | field      | value                                              | match_type | data_type |
      | message    | livraison terminée                                 | includes_in_array | array |
      | statusCode | 400                                                | exact      | number    |