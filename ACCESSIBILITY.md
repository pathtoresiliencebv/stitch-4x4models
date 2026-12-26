<!-- accessibility-md:managed-v1 -->
# Accessibility — 4x4models

## Project

- Project: 4x4models
- Repository: https://github.com/pathtoresiliencebv/stitch-4x4models
- Accountable role: project maintainers; a named accessibility owner is not yet recorded.
- Baseline adopted: 2026-11-06. This date is not an accessibility evaluation date.
- Target: WCAG 2.2 Level AA for web experiences; platform equivalents for native interfaces.

## Scope

First-party interfaces, documentation, generated output, and complete user tasks
are covered. Required third-party authentication, payments, embeds and documents
must be evaluated as part of those tasks. Specific routes, supported platforms,
representative tasks and dependency owners remain to be inventoried.
Non-UI packages must evaluate their documentation and any generated user-facing
output; do not invent browser coverage for a backend-only project.

## Status

**Partial automated evaluation.** This baseline records an agreement, not a WCAG
conformance claim, public accessibility statement, ACR/VPAT or legal assessment.
Existing project-specific evaluations, if present elsewhere, require verification
before being incorporated. Unknown barriers are not evidence of no barriers.

## Implementation

- Prefer native semantics and controls; expose accurate names, roles and states.
- Support keyboard operation, visible unobscured focus, logical reading order,
  and correct focus movement and restoration for dialogs.
- Label controls persistently; describe errors and announce important status.
- Meet applicable text and UI contrast requirements; never rely on color alone.
- Check zoom, reflow, text spacing, reduced motion and forced colors.
- Supply purposeful alternatives, captions, transcripts and accessible data.
- Test final rendered, embedded and exported output, including SVG and documents.
- Apply [A11Y.md implementation guidance](https://github.com/fecarrico/A11Y.md)
  alongside this agreement and [WCAG 2.2](https://www.w3.org/TR/WCAG22/).

## Testing

| Check | Current evidence |
|---|---|
| Policy and workflow installation | Local project check passed. CI pending. |
| Automated browser checks | Chrome and axe-core at 320 CSS px on both homepages, shop, journal, brands, login, registration, empty cart, checkout and four admin routes with simulated CMS data. Puck’s loading span still triggers aria-prohibited-attr. |
| Keyboard and focus tasks | Not recorded |
| Zoom, reflow, contrast and preferences | No page-level horizontal overflow in sampled states at 320 CSS px. Manual zoom and preference tests pending. |
| Screen readers / assistive technology | Not recorded |
| Testing with people with disabilities | Not recorded |

The **Accessibility policy** workflow checks document presence, required sections,
upstream provenance and unresolved placeholders on pushes, PRs and merge queues.
It does not inspect the product UI. The **Accessibility browser scan** workflow
is manually triggered with a public test URL; it uses axe-core with Chromium and
uploads a JSON report. It does not run automatically against an assumed URL.
Neither workflow alone makes its check mandatory for merge; branch rules are separate.

For each UI change, test relevant complete tasks and loading, empty, error and
success states. Record tool/browser/OS/AT versions, routes, settings, date and
findings. Use the [manual testing guide](https://github.com/fecarrico/ACCESSIBILITY.md/blob/bb235f3f07010dee4bd5ee7eecc263fd8a666ef3/examples/MANUAL_ACCESSIBILITY_TESTING_GUIDE.md).
Never report unperformed manual tests as passing.

## Known gaps and exceptions

The initial evidence inventory, representative browser/AT matrix and named owner
are open tasks. Product-specific barriers have not been assessed by this rollout.
Track each known barrier with affected task, impact, reproduction, owner,
workaround, target date and evidence. Exceptions need a reason, owner, expiry and
accessible alternative; they do not establish conformance.

## Reporting

Report barriers to the project maintainers through the repository issue tracker
when available. Include the task, expected/actual result, reproduction steps,
browser/OS/assistive-technology versions and relevant evidence. Do not post secrets
or personal data. A public accessible contact method, private reporting channel
and response-time commitment have not yet been verified and must be established
before presenting this document as a public accessibility statement.

## Priority and definition of done

Prioritize by user impact: blocked core task (critical), major task blocked or
burdensome workaround (high), substantial difficulty (medium), limited impact (low).
Tool severity is a triage input. Do not knowingly introduce critical/high barriers.
A UI change is ready when applicable automated checks pass, manual evidence or
explicit remaining gaps are recorded, findings have owners, and the final output
has been evaluated proportionately. Do not publish invented pass rates.

## Maintenance

Maintainers review this agreement when UI flows, dependencies or supported
platforms change and before releases. Replace unknowns with dated evidence.
Preserve project-specific requirements when updating the baseline. New projects
must include ACCESSIBILITY.md and the policy workflow at initialization.

## Source and attribution

Adapted from [fecarrico/ACCESSIBILITY.md](https://github.com/fecarrico/ACCESSIBILITY.md) at
revision `bb235f3f07010dee4bd5ee7eecc263fd8a666ef3` (retrieved 2026-11-06).
Template SHA256: `a6dd04a871b401e4ef541bd6056c69a77eff769ee9fb221c38a90d26ac54e1a4`.
Material AI assistance: Codex adapted the template and generated the workflow
integration; this statement does not imply human accessibility testing.

### Upstream MIT license

MIT License

Copyright (c) 2026 ACCESSIBILITY.md contributors

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
