import * as React from "react";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Compass,
  RotateCcw,
  Save,
} from "lucide-react";
import type {
  BusinessAssessmentDto,
  BusinessRoadmapDto,
  ServiceCategoryDto,
} from "@devashish/shared";
import { fetchBusinessNavigator, saveBusinessNavigator } from "@/api";
import {
  Alert,
  Badge,
  Button,
  Card,
  CardContent,
  Checkbox,
  FormField,
  Input,
  SelectField,
} from "@/components/ui";
import { getFriendlyErrorMessage } from "@/lib/utils";

const STORAGE_KEY = "dph_navigator_session_token";

const BUSINESS_TYPES = [
  "Agarbatti & Dhoop Manufacturing",
  "Perfume, Attar & Compounding",
  "Soap, Phenyl & Home Care",
  "D2C Fragrance Brand (Private Label)",
];

const BUSINESS_STAGES = [
  "Idea / Market Research",
  "New Brand Launch Setup",
  "Existing Manufacturer Scaling",
  "Wholesale & Export Expansion",
];

const BUDGET_BANDS = [
  "Under ₹1 Lakh (Small Batch / Trading)",
  "₹1 Lakh – ₹5 Lakh (Semi-Automated Launch)",
  "₹5 Lakh – ₹15 Lakh (Full Unit + Branding)",
  "₹15 Lakh+ (Industrial / Multi-Line Setup)",
];

export function BusinessNavigatorWidget({
  categories,
  initialSelectedIds,
}: {
  categories: ServiceCategoryDto[];
  initialSelectedIds: string[];
}) {
  const [open, setOpen] = React.useState(false);
  const [step, setStep] = React.useState(1);
  const [sessionToken, setSessionToken] = React.useState<string>(() => {
    if (typeof window === "undefined") return "";
    return window.localStorage.getItem(STORAGE_KEY) ?? "";
  });
  const [businessType, setBusinessType] = React.useState(BUSINESS_TYPES[0]!);
  const [businessStage, setBusinessStage] = React.useState(BUSINESS_STAGES[0]!);
  const [investmentBudget, setInvestmentBudget] = React.useState(
    BUDGET_BANDS[1]!,
  );
  const [targetCity, setTargetCity] = React.useState("");
  const [monthlyTarget, setMonthlyTarget] = React.useState("");
  const [objectiveNotes, setObjectiveNotes] = React.useState("");
  const [selectedIds, setSelectedIds] =
    React.useState<string[]>(initialSelectedIds);
  const [assessment, setAssessment] =
    React.useState<BusinessAssessmentDto | null>(null);
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (initialSelectedIds.length > 0 && selectedIds.length === 0) {
      setSelectedIds(initialSelectedIds);
    }
  }, [initialSelectedIds, selectedIds.length]);

  React.useEffect(() => {
    if (!sessionToken) return;
    fetchBusinessNavigator(sessionToken)
      .then((res) => {
        if (!res.assessment) return;
        const a = res.assessment;
        setAssessment(a);
        if (a.businessType) setBusinessType(a.businessType);
        if (a.businessStage) setBusinessStage(a.businessStage);
        if (a.investmentBudget) setInvestmentBudget(a.investmentBudget);
        if (a.currentStep) setStep(a.currentStep);
        if (a.selectedCategoryIdsJson?.length) {
          setSelectedIds(a.selectedCategoryIdsJson);
        }
        const ops = a.operationalJson ?? {};
        if (typeof ops.targetCity === "string") setTargetCity(ops.targetCity);
        if (typeof ops.monthlyTarget === "string") {
          setMonthlyTarget(ops.monthlyTarget);
        }
        if (typeof ops.objectiveNotes === "string") {
          setObjectiveNotes(ops.objectiveNotes);
        }
      })
      .catch(() => {});
  }, [sessionToken]);

  async function persistStep(nextStep: number, complete = false) {
    setError(null);
    setSaving(true);
    try {
      const res = await saveBusinessNavigator({
        sessionToken: sessionToken || undefined,
        businessType,
        businessStage,
        investmentBudget,
        operationalJson: {
          targetCity: targetCity.trim(),
          monthlyTarget: monthlyTarget.trim(),
          objectiveNotes: objectiveNotes.trim(),
        },
        selectedCategoryIdsJson: selectedIds,
        currentStep: nextStep,
        complete,
      });
      setAssessment(res.assessment);
      setStep(nextStep);
      if (res.assessment.sessionToken && typeof window !== "undefined") {
        window.localStorage.setItem(STORAGE_KEY, res.assessment.sessionToken);
        setSessionToken(res.assessment.sessionToken);
      }
    } catch (err) {
      setError(
        getFriendlyErrorMessage(
          err,
          "Unable to save your business assessment progress.",
        ),
      );
    } finally {
      setSaving(false);
    }
  }

  function toggleCategory(id: string) {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  }

  const roadmap =
    assessment?.isCompleted &&
    assessment.roadmapJson &&
    "recommendedCategories" in assessment.roadmapJson
      ? (assessment.roadmapJson as BusinessRoadmapDto)
      : null;

  return (
    <Card className="border-indigo/20 bg-surface">
      <CardContent className="p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Badge variant="indigo">Optional 5-Stage Assessment</Badge>
              {assessment?.isCompleted ? (
                <Badge variant="success">Roadmap Ready</Badge>
              ) : assessment ? (
                <Badge variant="champagne">
                  Saved at Stage {assessment.currentStep} of 5
                </Badge>
              ) : null}
            </div>
            <h3 className="font-serif text-2xl font-semibold text-charcoal">
              Fragrance Business Navigator
            </h3>
            <p className="text-xs text-muted max-w-2xl">
              Need a personalized launch roadmap? Answer 5 quick operational
              questions to get recommended supplier categories, learning
              modules, and next steps. Progress saves automatically so you can
              resume anytime.
            </p>
          </div>

          <Button
            type="button"
            variant={open ? "outline" : "consultancy"}
            onClick={() => setOpen((v) => !v)}
          >
            <Compass className="h-4 w-4" aria-hidden="true" />
            {open
              ? "Collapse Navigator"
              : roadmap
                ? "View Saved Roadmap"
                : assessment
                  ? "Resume Assessment"
                  : "Launch 5-Stage Navigator"}
          </Button>
        </div>

        {open ? (
          <div className="border-t border-border-subtle pt-5 space-y-5">
            {error ? <Alert variant="error">{error}</Alert> : null}

            {roadmap ? (
              <div className="space-y-5">
                <div className="rounded-lg border border-success/30 bg-success-soft/40 p-4 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-2 text-sm font-semibold text-success">
                      <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                      Your Personalized Business Roadmap
                    </span>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setAssessment({ ...assessment!, isCompleted: false });
                        setStep(1);
                      }}
                    >
                      <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                      Edit Answers
                    </Button>
                  </div>
                  <p className="text-xs text-charcoal">
                    {roadmap.consultancySummary}
                  </p>
                  <p className="text-[11px] text-muted">
                    {roadmap.indicativeBudgetNote}
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                  <Card className="bg-ivory">
                    <CardContent className="p-4 space-y-2">
                      <p className="text-xs font-semibold uppercase tracking-wider text-indigo">
                        Recommended Supplier Categories
                      </p>
                      <ul className="space-y-1.5 text-xs">
                        {roadmap.recommendedCategories.map((c) => (
                          <li
                            key={c.id}
                            className="flex items-center justify-between gap-2"
                          >
                            <span className="font-medium text-charcoal">
                              {c.shortTag || c.name}
                            </span>
                            <Badge variant="outline">
                              {c.matchedVendors} verified
                            </Badge>
                          </li>
                        ))}
                      </ul>
                    </CardContent>
                  </Card>

                  <Card className="bg-ivory">
                    <CardContent className="p-4 space-y-2">
                      <p className="text-xs font-semibold uppercase tracking-wider text-indigo">
                        Recommended Learning Modules
                      </p>
                      <ul className="space-y-1.5 text-xs">
                        {roadmap.recommendedModules.map((m) => (
                          <li key={m.id}>
                            <p className="font-medium text-charcoal">
                              Module {m.moduleNumber}: {m.title}
                            </p>
                          </li>
                        ))}
                      </ul>
                    </CardContent>
                  </Card>

                  <Card className="bg-ivory">
                    <CardContent className="p-4 space-y-2">
                      <p className="text-xs font-semibold uppercase tracking-wider text-indigo">
                        Suggested Next Tasks
                      </p>
                      <ul className="space-y-2 text-xs">
                        {roadmap.suggestedTasks.map((t) => (
                          <li key={t.step}>
                            <p className="font-semibold text-charcoal">
                              {t.step}. {t.title}
                            </p>
                            <p className="text-muted">{t.detail}</p>
                          </li>
                        ))}
                      </ul>
                    </CardContent>
                  </Card>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center gap-2">
                  {[1, 2, 3, 4, 5].map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setStep(s)}
                      className={`rounded-full px-3 py-1 text-xs font-medium cursor-pointer border ${
                        step === s
                          ? "border-indigo bg-indigo text-surface"
                          : s < step
                            ? "border-success/40 bg-success-soft text-success"
                            : "border-border-subtle bg-ivory text-muted"
                      }`}
                    >
                      Stage {s}
                    </button>
                  ))}
                </div>

                {step === 1 ? (
                  <FormField
                    label="Stage 1: What type of fragrance or incense business are you building?"
                    htmlFor="nav-btype"
                  >
                    <SelectField
                      id="nav-btype"
                      value={businessType}
                      onValueChange={setBusinessType}
                      options={BUSINESS_TYPES.map((t) => ({
                        value: t,
                        label: t,
                      }))}
                    />
                  </FormField>
                ) : null}

                {step === 2 ? (
                  <FormField
                    label="Stage 2: What is your current business stage?"
                    htmlFor="nav-bstage"
                  >
                    <SelectField
                      id="nav-bstage"
                      value={businessStage}
                      onValueChange={setBusinessStage}
                      options={BUSINESS_STAGES.map((t) => ({
                        value: t,
                        label: t,
                      }))}
                    />
                  </FormField>
                ) : null}

                {step === 3 ? (
                  <FormField
                    label="Stage 3: Indicative investment budget band"
                    htmlFor="nav-budget"
                    hint="Used only to match appropriate MOQs and machinery/vendor tiers."
                  >
                    <SelectField
                      id="nav-budget"
                      value={investmentBudget}
                      onValueChange={setInvestmentBudget}
                      options={BUDGET_BANDS.map((t) => ({
                        value: t,
                        label: t,
                      }))}
                    />
                  </FormField>
                ) : null}

                {step === 4 ? (
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    <FormField
                      label="Stage 4: Target City / State for Manufacturing or Supply"
                      htmlFor="nav-city"
                    >
                      <Input
                        id="nav-city"
                        placeholder="e.g. Indore, MP"
                        value={targetCity}
                        onChange={(e) => setTargetCity(e.target.value)}
                      />
                    </FormField>
                    <FormField
                      label="Expected Monthly Output / Batch Target"
                      htmlFor="nav-output"
                    >
                      <Input
                        id="nav-output"
                        placeholder="e.g. 500 Kg raw sticks / month"
                        value={monthlyTarget}
                        onChange={(e) => setMonthlyTarget(e.target.value)}
                      />
                    </FormField>
                  </div>
                ) : null}

                {step === 5 ? (
                  <div className="space-y-3">
                    <p className="text-sm font-semibold text-charcoal">
                      Stage 5: Select Required Services &amp; Objectives
                    </p>
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                      {categories.map((c) => {
                        const checked = selectedIds.includes(c.id);
                        return (
                          <label
                            key={c.id}
                            className={`flex items-center gap-2.5 rounded-md border p-2.5 text-xs cursor-pointer ${
                              checked
                                ? "border-indigo bg-indigo/5 font-semibold"
                                : "border-border-subtle bg-ivory"
                            }`}
                          >
                            <Checkbox
                              checked={checked}
                              onChange={() => toggleCategory(c.id)}
                            />
                            <span>{c.shortTag || c.name}</span>
                          </label>
                        );
                      })}
                    </div>
                    <FormField
                      label="Specific Business Objectives (Optional)"
                      htmlFor="nav-obj"
                    >
                      <Input
                        id="nav-obj"
                        placeholder="e.g. Launch 8 premium masala SKUs + D2C store"
                        value={objectiveNotes}
                        onChange={(e) => setObjectiveNotes(e.target.value)}
                      />
                    </FormField>
                  </div>
                ) : null}

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border-subtle pt-4">
                  <div className="flex gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={step === 1 || saving}
                      onClick={() => setStep((s) => Math.max(1, s - 1))}
                    >
                      <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                      Back
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      isLoading={saving}
                      onClick={() => void persistStep(step, false)}
                    >
                      <Save className="h-3.5 w-3.5" aria-hidden="true" />
                      Save Progress
                    </Button>
                  </div>

                  {step < 5 ? (
                    <Button
                      type="button"
                      variant="consultancy"
                      size="sm"
                      isLoading={saving}
                      onClick={() => void persistStep(step + 1, false)}
                    >
                      Save &amp; Continue
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Button>
                  ) : (
                    <Button
                      type="button"
                      variant="consultancy"
                      size="sm"
                      isLoading={saving}
                      onClick={() => void persistStep(5, true)}
                    >
                      Generate My Roadmap
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Button>
                  )}
                </div>
              </div>
            )}
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}
