import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../app/providers/auth_provider.dart';
import '../../../app/router/router.dart';
import '../../../app/theme/app_theme.dart';

/// Backwards-compatible entry point for `lebonplan://invitation` deep links.
///
/// The legacy UX-only invitation flow has been replaced by the real agency
/// invitation API : agencies share a short code, transporters / relay
/// representatives type it in via [AppRoutes.joinAgency]. This screen acts as
/// a redirector so that any old link still lands somewhere meaningful.
class InvitationScreen extends ConsumerWidget {
  const InvitationScreen({
    super.key,
    this.type,
    this.agencyName,
    this.prefilledEmail,
  });

  final String? type;
  final String? agencyName;
  final String? prefilledEmail;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('Invitation'),
        leading: IconButton(
          icon: const Icon(Icons.arrow_back),
          onPressed: () => context.pop(),
        ),
      ),
      body: SafeArea(
        child: Padding(
          padding: const EdgeInsets.all(24),
          child: Column(
            mainAxisAlignment: MainAxisAlignment.center,
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Container(
                width: 96,
                height: 96,
                alignment: Alignment.center,
                decoration: BoxDecoration(
                  color: AppTheme.primaryColor.withValues(alpha: 0.15),
                  shape: BoxShape.circle,
                ),
                child: const Icon(Icons.business_center,
                    size: 44, color: AppTheme.primaryLight),
              ),
              const SizedBox(height: 24),
              Text(
                agencyName != null
                    ? 'Vous êtes invité par ${agencyName!}'
                    : 'Rejoindre une agence',
                textAlign: TextAlign.center,
                style: Theme.of(context).textTheme.titleLarge?.copyWith(
                      fontWeight: FontWeight.bold,
                      color: AppTheme.textLight,
                    ),
              ),
              const SizedBox(height: 8),
              const Text(
                'Le rattachement à une agence se fait désormais via un code d\'invitation. '
                'Demandez le code à l\'agence puis saisissez-le dans l\'application.',
                textAlign: TextAlign.center,
                style: TextStyle(color: AppTheme.textLightSecondary, height: 1.4),
              ),
              const SizedBox(height: 32),
              _Cta(
                ref: ref,
                onContinue: () => _routeAfterAuth(context, ref),
              ),
            ],
          ),
        ),
      ),
    );
  }

  void _routeAfterAuth(BuildContext context, WidgetRef ref) {
    final authState = ref.read(authProvider);
    if (!authState.isAuthenticated) {
      context.go(AppRoutes.login);
      return;
    }
    context.go(AppRoutes.joinAgency);
  }
}

class _Cta extends StatelessWidget {
  const _Cta({required this.ref, required this.onContinue});

  final WidgetRef ref;
  final VoidCallback onContinue;

  @override
  Widget build(BuildContext context) {
    final isAuth = ref.watch(authProvider).isAuthenticated;
    return Column(
      children: [
        ElevatedButton.icon(
          onPressed: onContinue,
          icon: Icon(isAuth ? Icons.arrow_forward : Icons.login),
          label: Text(isAuth ? 'Saisir le code' : 'Se connecter'),
          style: ElevatedButton.styleFrom(
            padding: const EdgeInsets.symmetric(vertical: 14),
          ),
        ),
        if (!isAuth) ...[
          const SizedBox(height: 8),
          OutlinedButton(
            onPressed: () =>
                Navigator.of(context).pushReplacementNamed(AppRoutes.register),
            child: const Text('Créer un compte'),
          ),
        ],
      ],
    );
  }
}
