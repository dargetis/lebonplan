import 'package:json_annotation/json_annotation.dart';

part 'auth.g.dart';

// ============ Request DTOs ============

@JsonSerializable(createFactory: false)
class LoginRequest {
  const LoginRequest({required this.email, required this.password});

  final String email;
  final String password;

  Map<String, dynamic> toJson() => _$LoginRequestToJson(this);
}

@JsonSerializable(createFactory: false)
class RegisterRequest {
  const RegisterRequest({required this.email, required this.password});

  final String email;
  final String password;

  Map<String, dynamic> toJson() => _$RegisterRequestToJson(this);
}

@JsonSerializable(createFactory: false)
class VerifyAccountRequest {
  const VerifyAccountRequest({required this.email, required this.code});

  final String email;
  final String code;

  Map<String, dynamic> toJson() => _$VerifyAccountRequestToJson(this);
}

@JsonSerializable(createFactory: false)
class ResendCodeRequest {
  const ResendCodeRequest({required this.email});

  final String email;

  Map<String, dynamic> toJson() => _$ResendCodeRequestToJson(this);
}

@JsonSerializable(createFactory: false)
class ForgetPasswordEmailRequest {
  const ForgetPasswordEmailRequest({required this.email});

  final String email;

  Map<String, dynamic> toJson() => _$ForgetPasswordEmailRequestToJson(this);
}

@JsonSerializable(createFactory: false)
class VerifyResetCodeRequest {
  const VerifyResetCodeRequest({required this.email, required this.code});

  final String email;
  final String code;

  Map<String, dynamic> toJson() => _$VerifyResetCodeRequestToJson(this);
}

@JsonSerializable(createFactory: false)
class ResetPasswordRequest {
  const ResetPasswordRequest({required this.newPassword});

  final String newPassword;

  Map<String, dynamic> toJson() => _$ResetPasswordRequestToJson(this);
}

// ============ Response DTOs ============

@JsonSerializable()
class LoginData {
  const LoginData({required this.token, required this.user});

  final String token;
  final LoginUser user;

  factory LoginData.fromJson(Map<String, dynamic> json) => _$LoginDataFromJson(json);
}

@JsonSerializable()
class LoginUser {
  const LoginUser({
    required this.id,
    required this.email,
    required this.roles,
  });

  final int id;
  final String email;
  final List<String> roles;

  factory LoginUser.fromJson(Map<String, dynamic> json) => _$LoginUserFromJson(json);
}

@JsonSerializable()
class VerifyResetCodeData {
  const VerifyResetCodeData({required this.token});

  final String token;

  factory VerifyResetCodeData.fromJson(Map<String, dynamic> json) =>
      _$VerifyResetCodeDataFromJson(json);
}

