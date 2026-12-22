package com.courtbooking.architecture;

import static org.assertj.core.api.Assertions.assertThat;

import com.tngtech.archunit.core.domain.JavaClasses;
import com.tngtech.archunit.core.importer.ClassFileImporter;
import com.tngtech.archunit.lang.ArchRule;
import java.util.stream.Stream;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.MethodSource;

/** Each rule fails when it is broken: the classes under {@code archfixtures} break them on purpose. */
class ArchitectureRulesTest {

    private static final ArchitectureRules RULES = new ArchitectureRules("archfixtures");

    private static final JavaClasses BROKEN = new ClassFileImporter().importPackages("archfixtures");

    static Stream<String> modules() {
        return ArchitectureRules.MODULES.keySet().stream();
    }

    @ParameterizedTest
    @MethodSource("modules")
    void theDependencyRuleReportsExactlyTheForbiddenModules(String module) {
        String report = report(RULES.mayOnlyUseWhatIsAllowed(module));

        modules().filter(other -> !other.equals(module)).forEach(other -> {
            String dependency = capitalized(other) + "Api";
            if (other.equals("shared") || ArchitectureRules.MODULES.get(module).contains(other)) {
                assertThat(report).as("%s may use %s", module, other).doesNotContain(dependency);
            } else {
                assertThat(report).as("%s may not use %s", module, other).contains(dependency);
            }
        });
    }

    @Test
    void sharedIsTheOneThatUsesNobody() {
        assertThat(report(RULES.mayOnlyUseWhatIsAllowed("shared")))
                .contains("IdentityApi", "ClubApi", "BookingApi", "PaymentApi", "NotificationApi");
    }

    @Test
    void reachingIntoAnInternalPackageIsReported() {
        assertThat(report(RULES.internalIsPrivateTo("club"))).contains("ReachesIntoClubInternal", "ClubSecret");
        assertThat(RULES.internalIsPrivateTo("payment").evaluate(BROKEN).hasViolation()).isFalse();
    }

    @Test
    void aCycleIsReported() {
        assertThat(report(RULES.modulesHaveNoCycles())).contains("Cycle detected");
    }

    @Test
    void aPackageThatIsNotAModuleIsReported() {
        assertThat(report(RULES.everyPackageIsAModule())).contains("BillingApi").doesNotContain("ClubApi");
    }

    @Test
    void implementationInAPublicPackageIsReported() {
        assertThat(report(RULES.publicPackagesHoldNoImplementation()))
                .contains("PublicComponent", "PublicEntity", "PublicRepository")
                .doesNotContain("ClubApi");
    }

    @Test
    void aPackageBesideTheRootAndInternalOnesIsReported() {
        assertThat(report(RULES.modulesHoldOnlyARootPackageAndInternal()))
                .contains("PublicWebComponent")
                .doesNotContain("ClubSecret", "ClubApi");
    }

    @Test
    void fieldInjectionIsReported() {
        assertThat(report(RULES.dependenciesAreInjectedThroughConstructors())).contains("InjectsAField.task");
    }

    @Test
    void readingTheSystemClockIsReported() {
        assertThat(report(RULES.timeComesFromTheInjectedClock()))
                .contains(Stream.of("instant(", "today(", "ownClock(", "instantReference(", "insideALambda(", "millis(",
                                "millisReference(", "date(", "dateReference(")
                        .map(method -> "ReadsTheSystemClock." + method)
                        .toArray(String[]::new))
                .doesNotContain("ReadsTheSystemClock.fine(", "ReadsTheSystemClock.dateOf(");
    }

    private static String report(ArchRule rule) {
        var result = rule.evaluate(BROKEN);
        assertThat(result.hasViolation()).as(rule.getDescription()).isTrue();
        return result.getFailureReport().toString();
    }

    private static String capitalized(String module) {
        return Character.toUpperCase(module.charAt(0)) + module.substring(1);
    }
}
