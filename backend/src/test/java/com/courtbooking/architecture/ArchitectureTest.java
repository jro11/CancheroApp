package com.courtbooking.architecture;

import com.tngtech.archunit.core.domain.JavaClasses;
import com.tngtech.archunit.core.importer.ClassFileImporter;
import com.tngtech.archunit.core.importer.ImportOption;
import java.util.stream.Stream;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.MethodSource;

/** The application keeps the rules. */
class ArchitectureTest {

    private static final ArchitectureRules RULES = new ArchitectureRules("com.courtbooking");

    private static final JavaClasses APPLICATION = new ClassFileImporter()
            .withImportOption(ImportOption.Predefined.DO_NOT_INCLUDE_TESTS)
            .importPackages("com.courtbooking");

    static Stream<String> modules() {
        return ArchitectureRules.MODULES.keySet().stream();
    }

    @ParameterizedTest
    @MethodSource("modules")
    void aModuleUsesOnlyWhatItMay(String module) {
        RULES.mayOnlyUseWhatIsAllowed(module).check(APPLICATION);
    }

    @ParameterizedTest
    @MethodSource("modules")
    void nobodyReachesIntoAnInternalPackage(String module) {
        RULES.internalIsPrivateTo(module).check(APPLICATION);
    }

    @Test
    void modulesHaveNoCycles() {
        RULES.modulesHaveNoCycles().check(APPLICATION);
    }

    @Test
    void everyPackageIsAModule() {
        RULES.everyPackageIsAModule().check(APPLICATION);
    }

    @Test
    void modulesHoldOnlyARootPackageAndInternal() {
        RULES.modulesHoldOnlyARootPackageAndInternal().check(APPLICATION);
    }

    @Test
    void publicPackagesHoldNoImplementation() {
        RULES.publicPackagesHoldNoImplementation().check(APPLICATION);
    }

    @Test
    void dependenciesAreInjectedThroughConstructors() {
        RULES.dependenciesAreInjectedThroughConstructors().check(APPLICATION);
    }

    @Test
    void timeComesFromTheInjectedClock() {
        RULES.timeComesFromTheInjectedClock().check(APPLICATION);
    }
}
