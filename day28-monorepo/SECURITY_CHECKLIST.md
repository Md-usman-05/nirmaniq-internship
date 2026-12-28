# Security Checklist

- [ ] **1.** No hardcoded secrets or credentials; .env.example files contain placeholders only.
- [ ] **2.** .env and .env.local are untracked and ignored.
- [ ] **3.** JwtAuthGuard protects every non-public route.
- [ ] **4.** RolesGuard, @Roles, and ownership checks are present where needed.
- [ ] **5.** DTO validation and strict ValidationPipe plus route pipes are applied.
- [ ] **6.** Queries are parameterized and ILIKE wildcards are escaped.
- [ ] **7.** React escaping, no unsafe HTML/eval, and CSP remain aligned.
- [ ] **8.** Auth/API/upload limits and upload MIME, size, traversal controls are tested.
- [ ] **9.** Errors do not leak stack, database, or hash details; no production console logging.
- [ ] **10.** Helmet/CSP, explicit CORS origins, and production-disabled developer controls are confirmed.
