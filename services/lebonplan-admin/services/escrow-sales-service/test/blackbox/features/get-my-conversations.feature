@get-conversations @conversation
Feature: Récupérer mes conversations
  En tant qu'utilisateur authentifié
  Je veux récupérer la liste de mes conversations
  Pour voir toutes mes discussions actives et archivées

  Background:
    Given I ensure a "seller1" is authenticated for testing
    Given I ensure a "buyer1" is authenticated for testing
    Given I ensure a "buyer2" is authenticated for testing

  @basic-get @critical
  Scenario: Récupérer mes conversations avec succès
    Given I am authenticated as a "buyer1"
    And I have started a conversation with seller "seller1" with message "First conversation"
    When I get my conversations list
    Then the response status should be 200
    And the response should have field "conversations"
    And the response field "conversations" should be an array with at least 1 items

  @pagination @integration
  Scenario: Récupérer mes conversations avec pagination
    Given I am authenticated as a "buyer1"
    And I have started a conversation with seller "seller1" with message "Test conversation"
    When I get my conversations list with parameters "limit=1&offset=0"
    Then the response status should be 200
    And the response should have field "conversations"
    And the response should have field "totalCount"
    And the response should have field "limit"
    And the response should have field "offset"

  @archive-filter @critical
  Scenario: Récupérer uniquement les conversations non archivées (défaut)
    Given I am authenticated as a "buyer1"
    And I have started a conversation with seller "seller1" with message "Active conversation"
    And I have archived the conversation
    And I have started a conversation with seller "seller1" with message "New active conversation"
    When I get my conversations list
    Then the response status should be 200
    And the response should have field "conversations"
    And the response field "conversations" should be an array with 1 items
    And the response should have field "includeArchived"
    And the response field "includeArchived" should be "false"

  @archive-include @integration
  Scenario: Récupérer toutes les conversations incluant les archivées
    Given I am authenticated as a "buyer1"
    And I have started a conversation with seller "seller1" with message "Active conversation"
    And I have archived the conversation
    When I get my conversations list with parameters "includeArchived=true"
    Then the response status should be 200
    And the response should have field "conversations"
    And the response field "conversations" should be an array with at least 1 items
    And the response should have field "includeArchived"
    And the response field "includeArchived" should be "true"

  @auto-restore @critical
  Scenario: Redémarrer une conversation archivée la désarchive automatiquement
    Given I am authenticated as a "buyer1"
    And I have started a conversation with seller "seller1" with message "Initial conversation"
    And I have archived the conversation
    When I get my conversations list
    Then the response field "conversations" should be an array with 0 items
    When I have started a conversation with seller "seller1" with message "Restart conversation"
    And I get my conversations list
    Then the response status should be 200
    And the response field "conversations" should be an array with 1 items

  @validation @integration
  Scenario: Validation des limites de pagination
    Given I am authenticated as a "buyer1"
    When I get my conversations list with parameters "limit=150&offset=-5"
    Then the response status should be 200
    And the response field "limit" should be "100"
    And the response field "offset" should be "0"

  @error @401
  Scenario: Tentative de récupération sans authentification
    Given I have no authentication
    When I get my conversations list
    Then the response status should be 401