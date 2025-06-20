# Git Workflows and Version Control

## Overview

This document outlines the Git workflows, branch management strategies, and merge procedures for the LeBonPlan monorepo platform. It includes special considerations for handling the transition from legacy folder structures to the new monorepo organization.

## Branch Management

### Branch Structure

```
main                    # Production-ready code
├── develop            # Integration branch (if using GitFlow)
├── feature/*          # Feature development branches
├── hotfix/*           # Critical production fixes
└── release/*          # Release preparation branches
```

### Branch Naming Conventions

- **Feature branches**: `feature/service-name-feature-description`
  - Example: `feature/escrow-sales-payment-processing`
  - Example: `feature/users-service-dverify-integration`

- **Hotfix branches**: `hotfix/issue-description`
  - Example: `hotfix/payment-validation-error`

- **Release branches**: `release/v1.2.0`
  - Follow semantic versioning

### Branch Creation Guidelines

```bash
# Create feature branch from main
git checkout main
git pull origin main
git checkout -b feature/service-feature-name

# Create hotfix branch from main
git checkout main
git pull origin main
git checkout -b hotfix/critical-issue-description
```

## Monorepo Merge Strategy

### Handling Legacy Structure Conflicts

When merging feature branches that use the old folder structure, follow this temporary reorganization process to avoid conflicts:

#### Step 1: Prepare for Merge

```bash
# Switch to target branch (usually main)
git checkout main
git pull origin main

# Create a temporary branch for the merge
git checkout -b temp-merge-feature-name
```

#### Step 2: Temporarily Move Services to Root

```bash
# Move services from monorepo structure to root temporarily
mv services/announcements-service ./
mv services/users-service ./
mv services/notifications-service ./
mv services/escrow-sales-service ./
mv services/payments-service ./
mv services/logistics-service ./
```

#### Step 3: Merge the Feature Branch

```bash
# Merge the feature branch
git merge feature/branch-name

# Resolve any remaining conflicts
git add .
git commit -m "Merged feature-branch into restored structure"
```

#### Step 4: Restore Monorepo Structure

```bash
# Move services back to services/ directory
mv announcements-service services/
mv users-service services/
mv notifications-service services/
mv escrow-sales-service services/
mv payments-service services/
mv logistics-service services/
```

#### Step 5: Finalize the Merge

```bash
# Add and commit the reorganization
git add .
git commit -m "Reapply folder reorganization after merging feature-branch"

# Merge back to main
git checkout main
git merge temp-merge-feature-name

# Clean up temporary branch
git branch -d temp-merge-feature-name
```

### Why This Process is Necessary

- **Conflict Avoidance**: Prevents Git conflicts related to folder structure changes
- **Clean History**: Maintains a clean commit history with clear reorganization steps
- **Safe Integration**: Ensures code integrity during the transition period
- **Team Coordination**: Provides a standardized process for all team members

## Pull Request Workflow

### PR Creation Guidelines

1. **Branch Requirements**
   - Feature branch must be up-to-date with target branch
   - All tests must pass
   - Code must follow established patterns

2. **PR Title Format**
   ```
   feat(service-name): brief description of changes
   fix(service-name): brief description of bug fix
   docs(service-name): documentation updates
   refactor(service-name): code refactoring
   test(service-name): test additions or updates
   ```

3. **PR Description Template**
   ```markdown
   ## Summary
   Brief description of changes and their purpose.

   ## Changes Made
   - List of specific changes
   - Modified services/packages
   - New features or bug fixes

   ## Testing
   - [ ] Unit tests pass
   - [ ] Integration tests pass
   - [ ] Manual testing completed
   - [ ] Database migrations tested (if applicable)

   ## Dependencies
   - List any service dependencies
   - Required environment changes
   - Database schema changes

   ## Deployment Notes
   - Special deployment considerations
   - Environment variable changes
   - Configuration updates needed
   ```

### Code Review Process

#### Review Checklist

**Architecture & Design**
- [ ] Follows Clean Architecture principles
- [ ] Proper separation of concerns (Domain, Application, Infrastructure)
- [ ] Use cases implement Result<T> pattern
- [ ] Domain entities contain business logic

**Code Quality**
- [ ] TypeScript strict mode compliance
- [ ] No `any` types used
- [ ] Proper error handling
- [ ] Consistent naming conventions
- [ ] Swagger documentation complete

**Testing**
- [ ] Unit tests for business logic
- [ ] Integration tests for controllers
- [ ] Test coverage meets requirements
- [ ] Mock objects used appropriately

**Documentation**
- [ ] API documentation updated
- [ ] Code comments for complex logic
- [ ] README updates if needed
- [ ] Environment variable documentation

#### Review Assignment

- **Primary Review**: Lead developer or senior team member
- **Secondary Review**: Peer developer
- **Final Approval**: Tech lead or architect (for architectural changes)

## Commit Message Standards

### Format

```
type(scope): description

[optional body]

[optional footer]
```

### Types

- `feat`: New feature
- `fix`: Bug fix
- `docs`: Documentation changes
- `style`: Code style changes (formatting, etc.)
- `refactor`: Code refactoring without feature changes
- `test`: Test additions or modifications
- `chore`: Build process or auxiliary tool changes

### Examples

```bash
feat(escrow-sales): add payment processing use cases

Implement StartPaymentUseCase and ConfirmPaymentUseCase with proper
domain validation and event publishing to Kafka.

Closes #123

fix(users-service): resolve DVerify integration timeout

Increase timeout configuration and add retry logic for DVerify
authentication requests.

docs(api-gateway): update service discovery documentation

Add examples for Consul integration and health check endpoints.
```

## Release Management

### Release Process

1. **Prepare Release Branch**
   ```bash
   git checkout main
   git pull origin main
   git checkout -b release/v1.2.0
   ```

2. **Update Version Numbers**
   - Update `package.json` versions in all affected services
   - Update API documentation versions
   - Update deployment configurations

3. **Final Testing**
   - Run full test suite
   - Perform integration testing
   - Validate database migrations
   - Test service startup and health checks

4. **Create Release**
   ```bash
   git add .
   git commit -m "release: v1.2.0"
   git checkout main
   git merge release/v1.2.0
   git tag -a v1.2.0 -m "Release version 1.2.0"
   git push origin main --tags
   ```

5. **Deploy to Production**
   - Follow deployment guide procedures
   - Monitor service health
   - Verify functionality

### Hotfix Process

1. **Create Hotfix Branch**
   ```bash
   git checkout main
   git checkout -b hotfix/critical-issue
   ```

2. **Implement Fix**
   - Make minimal changes to address the issue
   - Add tests to prevent regression
   - Update documentation if needed

3. **Test Thoroughly**
   - Unit and integration tests
   - Manual testing in staging environment
   - Performance impact assessment

4. **Deploy Hotfix**
   ```bash
   git checkout main
   git merge hotfix/critical-issue
   git tag -a v1.2.1 -m "Hotfix version 1.2.1"
   git push origin main --tags
   ```

## Best Practices

### General Guidelines

- **Atomic Commits**: Each commit should represent a single logical change
- **Descriptive Messages**: Commit messages should clearly explain the what and why
- **Regular Integration**: Merge main into feature branches regularly
- **Clean History**: Use interactive rebase to clean up commit history before merging

### Monorepo Considerations

- **Service Isolation**: Changes should be scoped to specific services when possible
- **Shared Package Updates**: Consider impact on all consuming services
- **Database Migration Coordination**: Coordinate schema changes across services
- **Dependency Management**: Update shared dependencies carefully

### Conflict Resolution

1. **Identify Conflict Source**
   - Folder structure conflicts vs. code conflicts
   - Service-specific vs. shared package conflicts

2. **Resolution Strategy**
   - Use temporary reorganization for structure conflicts
   - Merge tools for code conflicts
   - Communicate with team for complex conflicts

3. **Validation After Resolution**
   - Run tests to ensure functionality
   - Verify service startup
   - Check integration points

## Tools and Automation

### Git Hooks

Set up pre-commit hooks for:
- Code formatting (Prettier)
- Linting (ESLint)
- Type checking (TypeScript)
- Test execution

### CI/CD Integration

- **Branch Protection**: Require PR reviews and passing tests
- **Automated Testing**: Run full test suite on all PRs
- **Deployment Automation**: Automated deployment on main branch updates
- **Health Monitoring**: Automated health checks post-deployment

## Troubleshooting

### Common Issues

**Merge Conflicts in Services Folder**
- Use temporary reorganization process
- Ensure all team members follow the same process

**Failed Merges Due to Dependencies**
- Update shared packages first
- Test compatibility before merging

**History Pollution**
- Use squash merges for feature branches
- Rebase feature branches before merging

### Recovery Procedures

**Failed Merge Recovery**
```bash
git merge --abort
git reset --hard HEAD
# Restart merge process
```

**Incorrect Folder Structure After Merge**
```bash
# Verify current structure
ls -la services/
# Manually reorganize if needed
git add .
git commit -m "Fix folder structure after merge"
```