import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../../app/providers/auth_provider.dart';
import '../../../app/router/router.dart';
import '../../../app/theme/app_theme.dart';

class OnboardingScreen extends ConsumerWidget {
  const OnboardingScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final authState = ref.watch(authProvider);
    final activeRole = authState.activeRole;
    final config = _onboardingConfig(activeRole ?? '');

    return Scaffold(
      body: SafeArea(
        child: Padding(
          padding: const EdgeInsets.symmetric(horizontal: 24),
          child: Column(
            children: [
              const Spacer(flex: 2),

              // Illustration
              Container(
                width: 120,
                height: 120,
                decoration: BoxDecoration(
                  gradient: LinearGradient(
                    begin: Alignment.topLeft,
                    end: Alignment.bottomRight,
                    colors: [
                      config.color.withValues(alpha: 0.2),
                      config.color.withValues(alpha: 0.05),
                    ],
                  ),
                  shape: BoxShape.circle,
                ),
                child: Icon(config.icon, size: 56, color: config.color),
              ),
              const SizedBox(height: 32),

              Text(
                config.title,
                style: Theme.of(context).textTheme.headlineSmall?.copyWith(
                      fontWeight: FontWeight.bold,
                      color: AppTheme.textLight,
                    ),
                textAlign: TextAlign.center,
              ),
              const SizedBox(height: 12),
              Text(
                config.subtitle,
                style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                      color: AppTheme.textLightSecondary,
                      height: 1.5,
                    ),
                textAlign: TextAlign.center,
              ),

              const SizedBox(height: 40),

              // Steps
              ...config.steps.map((step) => Padding(
                    padding: const EdgeInsets.only(bottom: 16),
                    child: Row(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Container(
                          width: 32,
                          height: 32,
                          decoration: BoxDecoration(
                            color: config.color.withValues(alpha: 0.15),
                            borderRadius: BorderRadius.circular(8),
                          ),
                          child: Center(
                            child: Text(
                              step.number,
                              style: TextStyle(
                                fontWeight: FontWeight.bold,
                                color: config.color,
                              ),
                            ),
                          ),
                        ),
                        const SizedBox(width: 12),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                step.title,
                                style: const TextStyle(
                                  fontWeight: FontWeight.w600,
                                  color: AppTheme.textLight,
                                ),
                              ),
                              const SizedBox(height: 2),
                              Text(
                                step.description,
                                style: const TextStyle(
                                  fontSize: 13,
                                  color: AppTheme.textLightSecondary,
                                ),
                              ),
                            ],
                          ),
                        ),
                      ],
                    ),
                  )),

              const Spacer(flex: 3),

              // CTA
              SizedBox(
                width: double.infinity,
                height: 52,
                child: ElevatedButton(
                  onPressed: () {
                    if (activeRole == 'transporter') {
                      context.push(AppRoutes.becomeTransporter);
                    } else if (activeRole == 'relay_point_representative') {
                      context.push(AppRoutes.becomeRelayPoint);
                    }
                  },
                  style: ElevatedButton.styleFrom(
                    backgroundColor: config.color,
                    foregroundColor: activeRole == 'transporter'
                        ? AppTheme.secondaryColor
                        : Colors.white,
                    shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.circular(14),
                    ),
                    elevation: 0,
                  ),
                  child: Text(
                    config.cta,
                    style: const TextStyle(
                      fontSize: 16,
                      fontWeight: FontWeight.w600,
                    ),
                  ),
                ),
              ),
              const SizedBox(height: 12),

              // Skip / Logout
              TextButton(
                onPressed: () => ref.read(authProvider.notifier).logout(),
                child: const Text(
                  'Se déconnecter',
                  style: TextStyle(color: AppTheme.textLightSecondary),
                ),
              ),
              const SizedBox(height: 16),
            ],
          ),
        ),
      ),
    );
  }

  _OnboardingConfig _onboardingConfig(String role) {
    switch (role) {
      case 'transporter':
        return _OnboardingConfig(
          icon: Icons.local_shipping,
          color: AppTheme.accentColor,
          title: 'Configurez votre profil transporteur',
          subtitle:
              'Avant de commencer à livrer des colis, vous devez enregistrer votre véhicule et vos informations de transport.',
          cta: 'Créer mon profil transporteur',
          steps: [
            _OnboardingStep('1', 'Décrivez votre véhicule',
                'Type, nom, informations et numéro de licence'),
            _OnboardingStep('2', 'Renseignez vos capacités',
                'Poids maximum et dimensions de chargement'),
            _OnboardingStep('3', 'Définissez vos zones',
                'Villes et quartiers que vous desservez'),
          ],
        );
      case 'relay_point_representative':
        return _OnboardingConfig(
          icon: Icons.store,
          color: AppTheme.successColor,
          title: 'Configurez votre point relais',
          subtitle:
              'Avant de recevoir des colis, vous devez enregistrer votre point relais avec ses coordonnées et capacités.',
          cta: 'Créer mon point relais',
          steps: [
            _OnboardingStep('1', 'Informations du point relais',
                'Nom, adresse et géolocalisation'),
            _OnboardingStep('2', 'Capacités de stockage',
                'Poids et dimensions maximales acceptées'),
            _OnboardingStep('3', 'Horaires et contact',
                'Vos heures d\'ouverture et coordonnées'),
          ],
        );
      default:
        return _OnboardingConfig(
          icon: Icons.person,
          color: AppTheme.primaryColor,
          title: 'Configurez votre profil',
          subtitle: 'Complétez votre profil pour commencer.',
          cta: 'Commencer',
          steps: [],
        );
    }
  }
}

class _OnboardingConfig {
  const _OnboardingConfig({
    required this.icon,
    required this.color,
    required this.title,
    required this.subtitle,
    required this.cta,
    required this.steps,
  });

  final IconData icon;
  final Color color;
  final String title;
  final String subtitle;
  final String cta;
  final List<_OnboardingStep> steps;
}

class _OnboardingStep {
  const _OnboardingStep(this.number, this.title, this.description);

  final String number;
  final String title;
  final String description;
}
