FROM maven:3.9-eclipse-temurin-17 AS build
WORKDIR /build
COPY pom.xml .
COPY src src
RUN --mount=type=cache,target=/root/.m2 mvn -B -q -DskipTests package

FROM eclipse-temurin:17-jre-alpine
RUN apk add --no-cache libreoffice-writer font-liberation font-carlito fontconfig
COPY --from=build /build/target/career-platform.jar /app.jar
USER 10001
ENTRYPOINT ["java","-jar","/app.jar"]
