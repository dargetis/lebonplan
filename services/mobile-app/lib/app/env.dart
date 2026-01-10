class AppEnv {
  const AppEnv({
    required this.usersServiceBaseUrl,
    required this.logisticsServiceBaseUrl,
    required this.notificationsServiceBaseUrl,
  });

  final Uri usersServiceBaseUrl;
  final Uri logisticsServiceBaseUrl;
  final Uri notificationsServiceBaseUrl;

  // ═══════════════════════════════════════════════════════════
  // CONFIGURATION API
  // ═══════════════════════════════════════════════════════════
  
  /// Base URL de l'API de production
  static const String _apiBase = 'https://api.lebonplan.cm/v1';

  /// Production environment
  factory AppEnv.prod() => AppEnv(
        usersServiceBaseUrl: Uri.parse('$_apiBase/users-service'),
        logisticsServiceBaseUrl: Uri.parse('$_apiBase/logistics-service'),
        notificationsServiceBaseUrl: Uri.parse('$_apiBase/notifications-service'),
      );

  /// Development environment (localhost)
  factory AppEnv.dev() => AppEnv(
        usersServiceBaseUrl: Uri.parse('http://localhost:3001'),
        logisticsServiceBaseUrl: Uri.parse('http://localhost:3005'),
        notificationsServiceBaseUrl: Uri.parse('http://localhost:3002'),
      );

  /// Environnement actuel - CHANGER ICI POUR BASCULER
  static AppEnv get current => AppEnv.prod();
}
