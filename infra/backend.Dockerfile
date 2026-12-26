# syntax=docker/dockerfile:1.7

FROM --platform=$BUILDPLATFORM eclipse-temurin:25-jdk-alpine AS build
WORKDIR /workspace

COPY docs/contracts ./docs/contracts
COPY backend/.mvn ./backend/.mvn
COPY backend/mvnw backend/pom.xml ./backend/
COPY backend/src ./backend/src

RUN chmod +x ./backend/mvnw \
    && cd backend \
    && ./mvnw package -DskipTests -B -ntp

FROM eclipse-temurin:25-jre-alpine AS runtime

RUN addgroup -S -g 10001 app \
    && adduser -S -u 10001 -G app app \
    && mkdir -p /app \
    && chown app:app /app

WORKDIR /app
COPY --from=build --chown=app:app /workspace/backend/target/backend-*.jar /app/app.jar

USER app
EXPOSE 8080

ENTRYPOINT ["java", "-XX:MaxRAMPercentage=75.0", "-jar", "/app/app.jar"]
