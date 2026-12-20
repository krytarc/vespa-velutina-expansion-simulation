cmake_minimum_required(VERSION 3.16)
project(vespa_engine C)

set(CMAKE_C_STANDARD 11)
set(CMAKE_C_STANDARD_REQUIRED ON)

add_library(vespa_engine SHARED
    src/model6.c
    src/fitness.c
)
target_include_directories(vespa_engine PUBLIC include)
target_compile_options(vespa_engine PRIVATE -O3 -Wall -Wextra -fPIC)
target_link_libraries(vespa_engine PRIVATE m)
