# CI/CD Pipeline

## Overview
Automated testing and building pipeline using GitLab CI/CD.

## Pipeline Stages

### 1. Lint
- **backend:lint** - TypeScript compilation check
- **mobile:lint** - TypeScript compilation check
- Runs only when relevant files change

### 2. Test
- **backend:test** - Runs all Jest tests with PostgreSQL
- **all:tests** - Runs on main/develop branches
- Generates coverage reports
- Uses PostgreSQL 15 service

### 3. Build
- **backend:build** - Compiles TypeScript to JavaScript
- Artifacts saved for 1 week

### 4. Security
- **security:audit** - npm audit on all dependencies
- Runs on main/develop branches only
- Allowed to fail without blocking pipeline

## Test Results

Current status: **19/19 tests passing** ✅

- Health checks: 1 test
- API routes: 2 tests
- Auth API: 8 tests
- User Profile API: 8 tests

## Running Locally

### Backend Tests
```powershell
cd src/backend
npm test
```

### Backend Lint
```powershell
cd src/backend
npx tsc --noEmit
```

### Mobile Lint
```powershell
cd src/mobile
npx tsc --noEmit
```

## CI/CD Features

✅ Automatic testing on every push
✅ TypeScript compilation checks
✅ Code coverage reports
✅ Security vulnerability scanning
✅ Caching for faster builds
✅ Runs only on changed files (optimized)

## Coverage Reports

Test coverage reports are generated and available in GitLab's coverage tab after each pipeline run.

## Pipeline Triggers

- **All branches**: Lint and test on file changes
- **main/develop**: Full test suite + security audit
- **Manual**: Can be triggered manually from GitLab UI


**Pipeline History**: All CI/CD runs are visible in GitLab under:
- `CI/CD > Pipelines` - Shows every run with timestamps and results
- `CI/CD > Jobs` - Individual job logs and artifacts
- `Repository > Graphs > CI/CD Charts` - Visual analytics

**What Can be Verified:**
- ✅ Automated testing runs on every commit
- ✅ All tests passing (19/19)
- ✅ Code coverage reporting
- ✅ Security vulnerability scanning
- ✅ TypeScript compilation checks
- ✅ Multi-stage pipeline (lint → test → build → security)
- ✅ PostgreSQL integration in CI environment
- ✅ Artifact management (coverage reports, build outputs)
- ✅ Smart caching for performance
- ✅ Branch-specific workflows

**Pipeline Artifacts Retention:**
- Coverage reports: 30 days
- Build outputs: 7 days
- Job logs: Permanent
