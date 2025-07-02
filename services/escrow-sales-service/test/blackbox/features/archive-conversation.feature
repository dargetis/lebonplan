@archive @conversation
Feature: Archiver une conversation
  En tant qu'utilisateur authentifié
  Je veux archiver une conversation
  Pour organiser mes discussions et masquer les conversations terminées

  Background:
    Given I ensure a "seller1" is authenticated for testing
    Given I ensure a "buyer1" is authenticated for testing
    Given I ensure a "buyer2" is authenticated for testing

  @buyer-archive @critical
  Scenario: Archivage par l'acheteur uniquement
    Given I am authenticated as a "buyer1"
    And I have started a conversation with seller "seller1" with message "Conversation buyer archives"
    When I PUT to "/v1/conversations/{conversationId}/archive"
    Then the response status should be 200
    And the response should have field "isArchivedByUser"
    And the response field "isArchivedByUser" should be "true"
    And the response should have field "isArchivedByBoth"
    And the response field "isArchivedByBoth" should be "false"
    And the response should have field "message"

  @seller-archive @critical
  Scenario: Archivage par le vendeur uniquement
    Given I am authenticated as a "buyer1"
    And I have started a conversation with seller "seller1" with message "Conversation seller will archive"
    Given I am authenticated as a "seller1"
    When I PUT to "/v1/conversations/{conversationId}/archive"
    Then the response status should be 200
    And the response should have field "isArchivedByUser"
    And the response field "isArchivedByUser" should be "true"
    And the response should have field "isArchivedByBoth"
    And the response field "isArchivedByBoth" should be "false"

  @both-archive @critical
  Scenario: Archivage par les deux participants (complet)
    Given I am authenticated as a "buyer1"
    And I have started a conversation with seller "seller1" with message "Conversation both will archive"
    When I PUT to "/v1/conversations/{conversationId}/archive"
    Then the response status should be 200
    And the response field "isArchivedByUser" should be "true"
    And the response field "isArchivedByBoth" should be "false"
    Given I am authenticated as a "seller1"
    When I PUT to "/v1/conversations/{conversationId}/archive"
    Then the response status should be 200
    And the response field "isArchivedByUser" should be "true"
    And the response field "isArchivedByBoth" should be "true"
    And the response should contain message about "both participants"

  @dto-check @integration
  Scenario: Vérification des champs DTO dans get conversation après archivage
    Given I am authenticated as a "buyer1"
    And I have started a conversation with seller "seller1" with message "Check DTO fields"
    And I PUT to "/v1/conversations/{conversationId}/archive"
    When I GET to "/v1/conversations/{conversationId}"
    Then the response status should be 200
    And the response field "isArchivedByUser" should be "true"
    And the response field "isArchivedByOther" should be "false"
    And the response field "isArchivedByBoth" should be "false"

  @dto-check @integration
  Scenario: Vérification des champs DTO quand les deux ont archivé
    Given I am authenticated as a "buyer1"
    And I have started a conversation with seller "seller1" with message "Both archived DTO check"
    And I PUT to "/v1/conversations/{conversationId}/archive"
    Given I am authenticated as a "seller1"
    And I PUT to "/v1/conversations/{conversationId}/archive"
    Given I am authenticated as a "buyer1"
    When I GET to "/v1/conversations/{conversationId}"
    Then the response status should be 200
    And the response field "isArchivedByUser" should be "true"
    And the response field "isArchivedByOther" should be "true"
    And the response field "isArchivedByBoth" should be "true"

  @error @404
  Scenario: Tentative d'archivage d'une conversation inexistante
    Given I am authenticated as a "buyer1"
    When I PUT to "/v1/conversations/nonexistent-conversation-id/archive"
    Then the response status should be 404

  @error @403
  Scenario: Tentative d'archivage d'une conversation d'autres utilisateurs
    Given I am authenticated as a "buyer1"
    And I have started a conversation with seller "seller1" with message "Private conversation"
    Given I am authenticated as a "buyer2"
    When I PUT to "/v1/conversations/{conversationId}/archive"
    Then the response status should be 403

  @error @401
  Scenario: Tentative d'archivage sans authentification
    Given I have no authentication
    When I PUT to "/v1/conversations/some-conversation-id/archive"
    Then the response status should be 401