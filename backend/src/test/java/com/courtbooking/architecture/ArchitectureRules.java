package com.courtbooking.architecture;

import static com.tngtech.archunit.lang.syntax.ArchRuleDefinition.classes;
import static com.tngtech.archunit.lang.syntax.ArchRuleDefinition.noClasses;
import static com.tngtech.archunit.library.dependencies.SlicesRuleDefinition.slices;

import com.tngtech.archunit.base.DescribedPredicate;
import com.tngtech.archunit.core.domain.AccessTarget.CodeUnitAccessTarget;
import com.tngtech.archunit.core.domain.JavaAccess;
import com.tngtech.archunit.core.domain.JavaConstructor;
import com.tngtech.archunit.lang.ArchRule;
import com.tngtech.archunit.library.GeneralCodingRules;
import jakarta.persistence.Entity;
import java.time.Clock;
import java.util.ArrayList;
import java.util.Date;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Stream;
import org.springframework.data.repository.Repository;
import org.springframework.stereotype.Component;

/**
 * The module rules of docs/02-architecture.md. The root package is a parameter, so
 * the same rules run on the application and on fixtures that break them.
 */
final class ArchitectureRules {

    /** Each module and the modules it may use, apart from itself and {@code shared}. */
    static final Map<String, Set<String>> MODULES = modules();

    /** The package generated from openapi.yaml. It is not a module, and everybody may use it. */
    private static final String GENERATED = "api";

    private final String root;

    ArchitectureRules(String root) {
        this.root = root;
    }

    private static Map<String, Set<String>> modules() {
        Set<String> core = Set.of("identity", "club", "booking", "payment");
        Map<String, Set<String>> modules = new LinkedHashMap<>();
        modules.put("shared", Set.of());
        modules.put("identity", Set.of());
        modules.put("club", Set.of("identity"));
        modules.put("payment", Set.of());
        modules.put("booking", Set.of("club", "identity", "payment"));
        // These use others, and nobody uses them.
        modules.put("notification", core);
        modules.put("player", core);
        modules.put("stats", core);
        modules.put("demo", core);
        modules.put("seed", core);
        return modules;
    }

    ArchRule mayOnlyUseWhatIsAllowed(String module) {
        String[] forbidden = MODULES.keySet().stream()
                .filter(other -> !other.equals(module))
                // shared uses nobody, and everybody may use it.
                .filter(other -> !other.equals("shared"))
                .filter(other -> !MODULES.get(module).contains(other))
                .map(this::everythingIn)
                .toArray(String[]::new);
        return noClasses().that().resideInAPackage(everythingIn(module))
                .should().dependOnClassesThat().resideInAnyPackage(forbidden)
                // stats, demo and seed have no classes yet.
                .allowEmptyShould(true);
    }

    ArchRule internalIsPrivateTo(String module) {
        return noClasses().that().resideOutsideOfPackage(everythingIn(module))
                .should().dependOnClassesThat().resideInAPackage(root + "." + module + ".internal..")
                .allowEmptyShould(true);
    }

    ArchRule modulesHaveNoCycles() {
        return slices().matching(root + ".(*)..").should().beFreeOfCycles();
    }

    ArchRule everyPackageIsAModule() {
        List<String> known = new ArrayList<>(MODULES.keySet().stream().map(this::everythingIn).toList());
        known.add(everythingIn(GENERATED));
        // The application class sits in the root package itself.
        known.add(root);
        return classes().that().resideInAPackage(root + "..")
                .should().resideInAnyPackage(known.toArray(String[]::new));
    }

    /** A module offers interfaces, records and events. What implements them is internal. */
    ArchRule publicPackagesHoldNoImplementation() {
        String[] publicPackages = MODULES.keySet().stream()
                .map(module -> root + "." + module)
                .toArray(String[]::new);
        return noClasses().that().resideInAnyPackage(publicPackages)
                .should().beMetaAnnotatedWith(Component.class)
                .orShould().beAnnotatedWith(Entity.class)
                .orShould().beAssignableTo(Repository.class);
    }

    /** A module is its root package, which others may use, and {@code internal}, which they may not. */
    ArchRule modulesHoldOnlyARootPackageAndInternal() {
        String[] modulePackages = MODULES.keySet().stream()
                .map(this::everythingIn)
                .toArray(String[]::new);
        String[] allowed = MODULES.keySet().stream()
                .flatMap(module -> Stream.of(root + "." + module, root + "." + module + ".internal.."))
                .toArray(String[]::new);
        return classes().that().resideInAnyPackage(modulePackages)
                .should().resideInAnyPackage(allowed);
    }

    ArchRule dependenciesAreInjectedThroughConstructors() {
        return GeneralCodingRules.NO_CLASSES_SHOULD_USE_FIELD_INJECTION;
    }

    /**
     * Time comes from the injected {@link Clock}; only ClockConfiguration creates one.
     * {@code Ids} is the exception: an id stays unique and ordered when a test moves the
     * business time.
     */
    ArchRule timeComesFromTheInjectedClock() {
        return noClasses().that().doNotHaveSimpleName("ClockConfiguration")
                .and().doNotHaveFullyQualifiedName(root + ".shared.Ids")
                // An access is a call or a method reference, such as Instant::now.
                .should().accessTargetWhere(new DescribedPredicate<JavaAccess<?>>("reads the system clock") {
                    @Override
                    public boolean test(JavaAccess<?> access) {
                        return access.getTarget() instanceof CodeUnitAccessTarget target && readsTheSystemClock(target);
                    }
                });
    }

    private static boolean readsTheSystemClock(CodeUnitAccessTarget target) {
        String owner = target.getOwner().getName();
        String name = target.getName();
        boolean nowWithoutClock = owner.startsWith("java.time.") && name.equals("now")
                && target.getRawParameterTypes().stream().noneMatch(type -> type.isEquivalentTo(Clock.class));
        boolean newSystemClock = owner.equals(Clock.class.getName())
                && (name.startsWith("system") || name.startsWith("tick"));
        boolean currentMillis = owner.equals(System.class.getName()) && name.equals("currentTimeMillis");
        boolean dateOfNow = owner.equals(Date.class.getName()) && name.equals(JavaConstructor.CONSTRUCTOR_NAME)
                && target.getRawParameterTypes().isEmpty();
        return nowWithoutClock || newSystemClock || currentMillis || dateOfNow;
    }

    private String everythingIn(String module) {
        return root + "." + module + "..";
    }
}
