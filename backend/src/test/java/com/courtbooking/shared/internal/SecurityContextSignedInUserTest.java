package com.courtbooking.shared.internal;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.util.UUID;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.security.authentication.AnonymousAuthenticationToken;
import org.springframework.security.authentication.TestingAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.authority.AuthorityUtils;
import org.springframework.security.core.context.SecurityContextHolder;

class SecurityContextSignedInUserTest {

    private final SecurityContextSignedInUser signedInUser = new SecurityContextSignedInUser();

    @AfterEach
    void signOut() {
        SecurityContextHolder.clearContext();
    }

    @Test
    void isEmptyForAJobWithNoAuthentication() {
        assertThat(signedInUser.id()).isEmpty();
    }

    @Test
    void isEmptyForAGuest() {
        signIn(new AnonymousAuthenticationToken("key", "anonymousUser",
                AuthorityUtils.createAuthorityList("ROLE_ANONYMOUS")));

        assertThat(signedInUser.id()).isEmpty();
    }

    @Test
    void isEmptyWhileNotAuthenticated() {
        signIn(new TestingAuthenticationToken(UUID.randomUUID().toString(), null));

        assertThat(signedInUser.id()).isEmpty();
    }

    @Test
    void isTheNameOfTheAuthentication() {
        UUID id = UUID.randomUUID();
        signIn(new TestingAuthenticationToken(id.toString(), null, "ROLE_USER"));

        assertThat(signedInUser.id()).contains(id);
    }

    /** A login that names the user by email is a bug; it must not look like a guest. */
    @Test
    void failsWhenTheNameIsNotAnId() {
        signIn(new TestingAuthenticationToken("ana@example.com", null, "ROLE_USER"));

        assertThatThrownBy(signedInUser::id).isInstanceOf(IllegalArgumentException.class);
    }

    private static void signIn(Authentication authentication) {
        SecurityContextHolder.getContext().setAuthentication(authentication);
    }
}
