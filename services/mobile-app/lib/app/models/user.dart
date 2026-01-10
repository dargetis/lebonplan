import 'package:json_annotation/json_annotation.dart';

part 'user.g.dart';

@JsonSerializable()
class User {
  const User({
    required this.id,
    required this.email,
    this.username,
    this.phone,
    this.profilePicture,
    required this.roles,
    this.createdAt,
    this.updatedAt,
  });

  final int id;
  final String email;
  final String? username;
  final String? phone;
  final String? profilePicture;
  final List<UserRole> roles;
  final DateTime? createdAt;
  final DateTime? updatedAt;

  factory User.fromJson(Map<String, dynamic> json) => _$UserFromJson(json);
  Map<String, dynamic> toJson() => _$UserToJson(this);

  /// Check if user has a specific role
  bool hasRole(String roleName) {
    return roles.any((r) => r.roleName == roleName);
  }

  bool get isAdmin => hasRole('admin');
  bool get isAgencyOwner => hasRole('agency_owner');
  bool get isTransporter => hasRole('transporter');
  bool get isRelayPointRepresentative => hasRole('relay_point_representative');
}

@JsonSerializable()
class UserRole {
  const UserRole({
    required this.id,
    required this.roleName,
    this.description,
  });

  final int id;
  final String roleName;
  final String? description;

  factory UserRole.fromJson(Map<String, dynamic> json) => _$UserRoleFromJson(json);
  Map<String, dynamic> toJson() => _$UserRoleToJson(this);
}

