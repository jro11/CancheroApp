package com.courtbooking.shared.internal;

import static com.courtbooking.shared.internal.WebConfiguration.API_BASE_PATH;

import jakarta.servlet.DispatcherType;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.annotation.web.configurers.LogoutConfigurer;
import org.springframework.security.config.annotation.web.configurers.RequestCacheConfigurer;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.web.servlet.HandlerExceptionResolver;

/**
 * A server-side session and CSRF protection for a single-page app (ADR 0005). A route
 * is private unless it is listed here; a test compares the list with openapi.yaml.
 */
@Configuration(proxyBeanMethods = false)
@EnableWebSecurity
class SecurityConfig {

    private static final String WEBHOOKS = API_BASE_PATH + "/webhooks/**";

    @Bean
    SecurityFilterChain securityFilterChain(HttpSecurity http,
            @Qualifier("handlerExceptionResolver") HandlerExceptionResolver exceptionResolver) {
        return http
                .authorizeHttpRequests(requests -> requests
                        .dispatcherTypeMatchers(DispatcherType.ERROR).permitAll()
                        .requestMatchers(API_BASE_PATH + "/auth/resend-verification").authenticated()
                        .requestMatchers(
                                API_BASE_PATH + "/auth/**",
                                API_BASE_PATH + "/clubs/**",
                                API_BASE_PATH + "/bookings/**",
                                API_BASE_PATH + "/booking-links",
                                WEBHOOKS,
                                API_BASE_PATH + "/dev/**",
                                API_BASE_PATH + "/demo/**",
                                "/actuator/health/**").permitAll()
                        .anyRequest().authenticated())
                // XSRF-TOKEN cookie and X-XSRF-TOKEN header. Webhooks are signed instead.
                .csrf(csrf -> csrf.spa().ignoringRequestMatchers(WEBHOOKS))
                // Without this, a rejected request would create a session to come back to.
                .requestCache(RequestCacheConfigurer::disable)
                // Logging out is an operation of the API.
                .logout(LogoutConfigurer::disable)
                .exceptionHandling(handling -> handling
                        .authenticationEntryPoint((request, response, exception) ->
                                exceptionResolver.resolveException(request, response, null, exception))
                        .accessDeniedHandler((request, response, exception) ->
                                exceptionResolver.resolveException(request, response, null, exception)))
                .build();
    }
}
