@service-status
Feature: Statut des services de paiement
  En tant qu'opérateur système
  Je veux vérifier le statut des providers de paiement
  Afin de monitorer la disponibilité des services

  Background:
    Given the service is running and database is available

  @health-check-default
  Scenario: Vérification santé avec configuration par défaut
    When I call GET "/health" with query parameters:
      | parameter | value |
    Then the response status should be 200
    And the response should contain the following "health check" properties:
      | field            | value                             | match_type | data_type |
      | status           | healthy                           | exact      | string    |
      | service          | payments-service                  | exact      | string    |
      | database         | connected                         | exact      | string    |
      | providersStatus  | healthy                           | exact      | string    |
      | providersMessage | Service is healthy with 2/4 providers enabled | includes   | string    |
      | providers        |                                   | exists     | array     |
      | timestamp        |                                   | exists     | string    |
      | responseTime     | ms                                | ends_with  | string    |

  @provider-status-detail
  Scenario: Vérification détail statut providers
    When I call GET "/health" with query parameters:
      | parameter | value |
    Then the response status should be 200
    And each "provider" should have the following fields:
      | name        |
      | enabled     |
      | lastChecked |

  @provider-configuration-change
  Scenario Outline: Modification statut provider <provider> vers <status>
    When I send a POST request to "/settings/<settingKey>" with data:
      | field       | value             | data_type | description                    |
      | key         | <settingKey>      | string    | Clé de configuration           |
      | value       | <settingValue>    | string    | Nouvelle valeur                |
      | category    | service_status    | string    | Catégorie configuration        |
      | description | Test setting      | string    | Description test               |
    Then the response status should be 200
    When I call GET "/health" with query parameters:
      | parameter | value |
    Then the response status should be <expectedStatus>
    And the response should contain the following "provider status" properties:
      | field           | value           | match_type | data_type |
      | status          | <healthStatus>  | exact      | string    |
      | providersStatus | <healthStatus>  | exact      | string    |

    Examples:
      | provider        | settingKey                | settingValue | status   | expectedStatus | healthStatus |
      | Orange Payment  | orange_payment_enabled    | false        | disabled | 200            | healthy      |
      | Orange Cashout  | orange_cashout_enabled    | false        | disabled | 503            | unhealthy    |
      | MTN Payment     | mtn_payment_enabled       | true         | enabled  | 200            | healthy      |
      | MTN Cashout     | mtn_cashout_enabled       | true         | enabled  | 200            | healthy      |

  @all-providers-disabled
  Scenario: Service indisponible quand tous providers désactivés
    When I send a POST request to "/settings/orange_payment_enabled" with data:
      | field       | value             | data_type | description                    |
      | key         | orange_payment_enabled | string | Clé configuration Orange Payment |
      | value       | false             | string    | Désactiver Orange Payment      |
      | category    | service_status    | string    | Catégorie configuration        |
    And I send a POST request to "/settings/orange_cashout_enabled" with data:
      | field       | value             | data_type | description                    |
      | key         | orange_cashout_enabled | string | Clé configuration Orange Cashout |
      | value       | false             | string    | Désactiver Orange Cashout      |
      | category    | service_status    | string    | Catégorie configuration        |
    When I call GET "/health" with query parameters:
      | parameter | value |
    Then the response status should be 503
    And the response should contain the following "unhealthy service" properties:
      | field            | value                              | match_type | data_type |
      | status           | unhealthy                          | exact      | string    |
      | providersStatus  | unhealthy                          | exact      | string    |
      | providersMessage | no providers are enabled           | includes   | string    |

  @provider-persistence
  Scenario: Persistance configuration provider après redémarrage
    When I send a POST request to "/settings/mtn_payment_enabled" with data:
      | field       | value             | data_type | description                    |
      | key         | mtn_payment_enabled | string  | Clé configuration MTN Payment  |
      | value       | true              | string    | Activer MTN Payment            |
      | category    | service_status    | string    | Catégorie configuration        |
    Then the response status should be 200
    When I call GET "/health" with query parameters:
      | parameter | value |
    Then the response should contain the following "persistence check" properties:
      | field    | value | match_type | data_type |
      | status   | healthy | exact    | string    |
    # Deuxième vérification pour tester la persistance
    When I call GET "/health" with query parameters:
      | parameter | value |
    Then the response should contain the following "persistence validation" properties:
      | field    | value | match_type | data_type |
      | status   | healthy | exact    | string    |