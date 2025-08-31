@webhook-capture
Feature: Capture de webhooks de paiement
  En tant que service de paiement
  Je veux capturer les webhooks des providers Y-Note
  Afin de traiter les mises à jour de paiement de manière fiable

  Background:
    Given the service is running and database is available

  @webhook-mtn-payment
  Scenario: Capture réussie webhook MTN Mobile Money payment
    When I send a POST request to "/webhooks/ynote/mtn/payment" with data:
      | field        | value                | data_type | description              |
      | event_type   | payment_completed    | string    | Type d'événement         |
      | payment_id   | MTN_PAY_{{timestamp}} | string    | ID unique de paiement    |
      | amount       | 5000                 | number    | Montant en centimes      |
      | currency     | XAF                  | string    | Devise                   |
      | status       | completed            | string    | Statut du paiement       |
      | signature    | VALID                | string    | Signature HMAC valide    |
    Then the response status should be 200
    And the response should contain the following "webhook capture" properties:
      | field     | value                         | match_type | data_type |
      | message   | Webhook captured successfully | includes   | string    |
      | webhookId |                              | exists     | string    |

  @webhook-orange-payment
  Scenario: Capture réussie webhook Orange Money payment
    When I send a POST request to "/webhooks/ynote/orange/payment" with data:
      | field        | value                  | data_type | description              |
      | event_type   | payment_completed      | string    | Type d'événement         |
      | payment_id   | OM_PAY_{{timestamp}}   | string    | ID unique de paiement    |
      | amount       | 3000                   | number    | Montant en centimes      |
      | currency     | XAF                    | string    | Devise                   |
      | status       | completed              | string    | Statut du paiement       |
      | signature    | VALID                  | string    | Signature HMAC valide    |
    Then the response status should be 200
    And the response should contain the following "webhook capture" properties:
      | field     | value                         | match_type | data_type |
      | message   | Webhook captured successfully | includes   | string    |
      | webhookId |                              | exists     | string    |

  @webhook-orange-cashout
  Scenario: Capture réussie webhook Orange Money cashout
    When I send a POST request to "/webhooks/ynote/orange/cashout" with data:
      | field        | value                    | data_type | description              |
      | event_type   | cashout_completed        | string    | Type d'événement         |
      | payment_id   | OM_CASH_{{timestamp}}    | string    | ID unique de cashout     |
      | amount       | 2000                     | number    | Montant en centimes      |
      | currency     | XAF                      | string    | Devise                   |
      | status       | completed                | string    | Statut du cashout        |
      | signature    | VALID                    | string    | Signature HMAC valide    |
    Then the response status should be 200
    And the response should contain the following "webhook capture" properties:
      | field     | value                         | match_type | data_type |
      | message   | Webhook captured successfully | includes   | string    |
      | webhookId |                              | exists     | string    |

  @webhook-mtn-cashout
  Scenario: Capture réussie webhook MTN Mobile Money cashout
    When I send a POST request to "/webhooks/ynote/mtn/cashout" with data:
      | field        | value                    | data_type | description              |
      | event_type   | cashout_completed        | string    | Type d'événement         |
      | payment_id   | MTN_CASH_{{timestamp}}   | string    | ID unique de cashout     |
      | amount       | 1500                     | number    | Montant en centimes      |
      | currency     | XAF                      | string    | Devise                   |
      | status       | completed                | string    | Statut du cashout        |
      | signature    | VALID                    | string    | Signature HMAC valide    |
    Then the response status should be 200
    And the response should contain the following "webhook capture" properties:
      | field     | value                         | match_type | data_type |
      | message   | Webhook captured successfully | includes   | string    |
      | webhookId |                              | exists     | string    |

  @webhook-signature-invalid
  Scenario Outline: Échec capture webhook avec signature invalide - <provider>
    When I send a POST request to "/webhooks/ynote/<endpoint>" with data:
      | field        | value                | data_type | description              |
      | event_type   | payment_completed    | string    | Type d'événement         |
      | payment_id   | <paymentId>          | string    | ID de paiement           |
      | amount       | 1000                 | number    | Montant en centimes      |
      | signature    | INVALID              | string    | Signature invalide       |
    Then the response status should be 400
    And the response should contain the following "error response" properties:
      | field   | value                  | match_type | data_type |
      | error   | Invalid signature      | includes   | string    |
      | message |                        | exists     | string    |

    Examples:
      | provider     | endpoint              | paymentId             |
      | MTN Payment  | mtn/payment          | MTN_INVALID_12345     |
      | Orange Payment| orange/payment       | OM_INVALID_12345      |
      | Orange Cashout| orange/cashout       | OM_CASH_INVALID_12345 |
      | MTN Cashout  | mtn/cashout          | MTN_CASH_INVALID_12345|

  @webhook-generic
  Scenario: Capture réussie webhook via endpoint générique
    When I send a POST request to "/webhooks/generic/custom-provider" with data:
      | field        | value                  | data_type | description              |
      | event_type   | custom_event           | string    | Type d'événement custom  |
      | payment_id   | CUSTOM_{{timestamp}}   | string    | ID unique custom         |
      | amount       | 7500                   | number    | Montant en centimes      |
      | provider     | custom-provider        | string    | Provider custom          |
      | signature    | VALID                  | string    | Signature HMAC valide    |
    Then the response status should be 200
    And the response should contain the following "webhook capture" properties:
      | field     | value                         | match_type | data_type |
      | message   | Webhook captured successfully | includes   | string    |
      | webhookId |                              | exists     | string    |